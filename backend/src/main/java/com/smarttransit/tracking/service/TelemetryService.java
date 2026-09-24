package com.smarttransit.tracking.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.entity.*;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.*;
import com.smarttransit.tracking.dto.BatchGpsTelemetryRequest;
import com.smarttransit.tracking.dto.BusLocationHistoryResponse;
import com.smarttransit.tracking.dto.GpsTelemetryIngestRequest;
import com.smarttransit.tracking.dto.LiveBusLocationDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TelemetryService {

    private static final Logger log = LoggerFactory.getLogger(TelemetryService.class);
    private static final String REDIS_BUS_LOCATION_PREFIX = "smarttransit:bus:location:";
    private static final Duration CACHE_TTL = Duration.ofMinutes(15);

    private final BusLocationRepository busLocationRepository;
    private final GpsLogRepository gpsLogRepository;
    private final BusRepository busRepository;
    private final TripRepository tripRepository;
    private final DriverRepository driverRepository;
    private final RedisTemplate<String, Object> redisTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;
    private final com.smarttransit.eta.service.EtaCalculationService etaCalculationService;

    public TelemetryService(BusLocationRepository busLocationRepository,
                            GpsLogRepository gpsLogRepository,
                            BusRepository busRepository,
                            TripRepository tripRepository,
                            DriverRepository driverRepository,
                            RedisTemplate<String, Object> redisTemplate,
                            SimpMessagingTemplate messagingTemplate,
                            ObjectMapper objectMapper,
                            @org.springframework.context.annotation.Lazy com.smarttransit.eta.service.EtaCalculationService etaCalculationService) {
        this.busLocationRepository = busLocationRepository;
        this.gpsLogRepository = gpsLogRepository;
        this.busRepository = busRepository;
        this.tripRepository = tripRepository;
        this.driverRepository = driverRepository;
        this.redisTemplate = redisTemplate;
        this.messagingTemplate = messagingTemplate;
        this.objectMapper = objectMapper;
        this.etaCalculationService = etaCalculationService;
    }

    @Transactional
    public LiveBusLocationDto ingestLocation(UUID authenticatedUserId, GpsTelemetryIngestRequest request) {
        // 1. Identify Driver from Authenticated User ID
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(authenticatedUserId).orElse(null);
        UUID driverId = (driver != null) ? driver.getId() : authenticatedUserId;
        String driverName = (driver != null && driver.getUser() != null) ? driver.getUser().getName() : "Driver";

        // 2. Identify Active Trip
        Trip trip = null;
        if (request.getTripId() != null) {
            trip = tripRepository.findById(request.getTripId()).orElse(null);
        } else if (driver != null) {
            trip = tripRepository.findFirstByDriverIdAndStatus(driver.getId(), TripStatus.IN_PROGRESS).orElse(null);
            if (trip == null) {
                trip = tripRepository.findFirstByDriverIdAndStatus(driver.getId(), TripStatus.PAUSED).orElse(null);
            }
        }

        // 3. Identify Bus
        UUID busId = request.getBusId();
        if (busId == null && trip != null && trip.getBus() != null) {
            busId = trip.getBus().getId();
        } else if (busId == null && driver != null && driver.getAssignedBus() != null) {
            busId = driver.getAssignedBus().getId();
        }

        if (busId == null) {
            throw new IllegalArgumentException("Cannot determine target bus for GPS telemetry ingestion");
        }

        final UUID targetBusId = busId;
        Bus bus = busRepository.findByIdAndDeletedFalse(targetBusId)
                .orElseThrow(() -> new ResourceNotFoundException("Bus not found with ID: " + targetBusId));

        LocalDateTime recordedAt = request.getRecordedAt() != null ? request.getRecordedAt() : LocalDateTime.now();
        LocalDateTime now = LocalDateTime.now();

        // 4. Update Bus Coordinates
        bus.setCurrentLatitude(request.getLatitude());
        bus.setCurrentLongitude(request.getLongitude());
        if (request.getSpeed() != null) {
            bus.setCurrentSpeed(request.getSpeed());
        }
        if (request.getBearing() != null) {
            bus.setCurrentBearing(request.getBearing());
        }
        bus.setLastLocationUpdate(recordedAt);
        busRepository.save(bus);

        // 5. Update Trip Context if trip is active
        UUID tripId = null;
        TripStatus tripStatus = null;
        UUID routeId = null;
        String routeNumber = null;
        String routeName = null;

        if (trip != null) {
            tripId = trip.getId();
            tripStatus = trip.getStatus();

            if (trip.getRoute() != null) {
                routeId = trip.getRoute().getId();
                routeNumber = trip.getRoute().getRouteNumber();
                routeName = trip.getRoute().getRouteName();
            }
        }

        // 6. Save to bus_locations table
        BusLocation busLocation = new BusLocation(
                bus.getId(),
                tripId,
                request.getLatitude(),
                request.getLongitude(),
                request.getSpeed(),
                request.getBearing(),
                request.getAccuracy(),
                recordedAt
        );
        busLocationRepository.save(busLocation);

        // 7. Save raw audit telemetry packet to gps_logs table
        GpsLog gpsLog = new GpsLog(
                bus.getId(),
                driverId,
                tripId,
                request.getLatitude(),
                request.getLongitude(),
                request.getSpeed(),
                request.getBearing(),
                request.getAccuracy(),
                request.getAltitude(),
                recordedAt
        );
        gpsLogRepository.save(gpsLog);

        // 8. Build Live Telemetry DTO
        LiveBusLocationDto liveDto = new LiveBusLocationDto(
                bus.getId(),
                bus.getBusNumber(),
                bus.getRegistrationNumber(),
                driverId,
                driverName,
                tripId,
                tripStatus,
                routeId,
                routeNumber,
                routeName,
                request.getLatitude(),
                request.getLongitude(),
                request.getSpeed(),
                request.getBearing(),
                request.getAccuracy(),
                recordedAt,
                now
        );

        // 9. Cache in Redis
        cacheLocationInRedis(liveDto);

        // 10. Broadcast via WebSocket STOMP
        broadcastLocation(liveDto);

        // 11. Dynamic ETA recalculation for active trip
        if (tripId != null) {
            try {
                etaCalculationService.calculateTripEta(tripId);
            } catch (Exception e) {
                log.debug("ETA calculation skipped for trip {}: {}", tripId, e.getMessage());
            }
        }

        return liveDto;
    }

    @Transactional
    public List<LiveBusLocationDto> ingestBatch(UUID authenticatedUserId, BatchGpsTelemetryRequest batchRequest) {
        if (batchRequest == null || batchRequest.getLocations() == null || batchRequest.getLocations().isEmpty()) {
            return Collections.emptyList();
        }

        List<LiveBusLocationDto> results = new ArrayList<>();
        // Process each packet in chronological order
        List<GpsTelemetryIngestRequest> sortedLocations = batchRequest.getLocations().stream()
                .sorted(Comparator.comparing(
                        loc -> loc.getRecordedAt() != null ? loc.getRecordedAt() : LocalDateTime.MIN
                ))
                .toList();

        for (GpsTelemetryIngestRequest req : sortedLocations) {
            LiveBusLocationDto dto = ingestLocation(authenticatedUserId, req);
            results.add(dto);
        }

        return results;
    }

    public LiveBusLocationDto getLiveBusLocation(UUID busId) {
        String cacheKey = REDIS_BUS_LOCATION_PREFIX + busId;
        try {
            Object cached = redisTemplate.opsForValue().get(cacheKey);
            if (cached != null) {
                LiveBusLocationDto dto = objectMapper.convertValue(cached, LiveBusLocationDto.class);
                if (dto.getRecordedAt() != null && dto.getRecordedAt().isAfter(LocalDateTime.now().minusMinutes(2))) {
                    return dto;
                }
            }
        } catch (Exception e) {
            log.warn("Failed to retrieve cached location from Redis for busId {}: {}", busId, e.getMessage());
        }

        // Fallback to PostgreSQL
        Bus bus = busRepository.findByIdAndDeletedFalse(busId)
                .orElseThrow(() -> new ResourceNotFoundException("Bus not found with ID: " + busId));

        BusLocation latestLocation = busLocationRepository.findTopByBusIdOrderByRecordedAtDesc(busId).orElse(null);
        if (latestLocation == null && bus.getCurrentLatitude() == null) {
            throw new ResourceNotFoundException("No tracking telemetry available for bus ID: " + busId);
        }

        Trip activeTrip = tripRepository.findFirstByBusIdAndStatus(busId, TripStatus.IN_PROGRESS).orElse(null);

        LocalDateTime recordedTime = latestLocation != null ? latestLocation.getRecordedAt() : bus.getLastLocationUpdate();
        boolean isActivelyStreaming = recordedTime != null && recordedTime.isAfter(LocalDateTime.now().minusMinutes(2));
        java.math.BigDecimal effectiveSpeed = isActivelyStreaming
                ? (latestLocation != null ? latestLocation.getSpeed() : bus.getCurrentSpeed())
                : java.math.BigDecimal.ZERO;
        java.math.BigDecimal effectiveBearing = isActivelyStreaming
                ? (latestLocation != null ? latestLocation.getBearing() : bus.getCurrentBearing())
                : java.math.BigDecimal.ZERO;

        LiveBusLocationDto liveDto = new LiveBusLocationDto(
                bus.getId(),
                bus.getBusNumber(),
                bus.getRegistrationNumber(),
                (activeTrip != null && activeTrip.getDriver() != null) ? activeTrip.getDriver().getId() : null,
                (activeTrip != null && activeTrip.getDriver() != null && activeTrip.getDriver().getUser() != null)
                        ? activeTrip.getDriver().getUser().getName() : null,
                (activeTrip != null) ? activeTrip.getId() : null,
                (activeTrip != null) ? activeTrip.getStatus() : null,
                (activeTrip != null && activeTrip.getRoute() != null) ? activeTrip.getRoute().getId() : null,
                (activeTrip != null && activeTrip.getRoute() != null) ? activeTrip.getRoute().getRouteNumber() : null,
                (activeTrip != null && activeTrip.getRoute() != null) ? activeTrip.getRoute().getRouteName() : null,
                latestLocation != null ? latestLocation.getLatitude() : bus.getCurrentLatitude(),
                latestLocation != null ? latestLocation.getLongitude() : bus.getCurrentLongitude(),
                effectiveSpeed,
                effectiveBearing,
                latestLocation != null ? latestLocation.getAccuracy() : null,
                recordedTime,
                recordedTime != null ? recordedTime : LocalDateTime.now().minusHours(1)
        );

        if (isActivelyStreaming) {
            cacheLocationInRedis(liveDto);
        }
        return liveDto;
    }

    public List<LiveBusLocationDto> getLiveRouteBuses(UUID routeId) {
        List<Trip> activeTrips = tripRepository.findByRouteIdAndStatus(routeId, TripStatus.IN_PROGRESS);
        List<LiveBusLocationDto> results = new ArrayList<>();

        for (Trip trip : activeTrips) {
            if (trip.getBus() != null) {
                try {
                    results.add(getLiveBusLocation(trip.getBus().getId()));
                } catch (Exception e) {
                    log.debug("Skipping bus {} without tracking info: {}", trip.getBus().getId(), e.getMessage());
                }
            }
        }
        return results;
    }

    public LiveBusLocationDto getLiveTripLocation(UUID tripId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found with ID: " + tripId));

        if (trip.getBus() != null) {
            return getLiveBusLocation(trip.getBus().getId());
        }

        throw new ResourceNotFoundException("Trip has no assigned bus to track");
    }

    public List<LiveBusLocationDto> getLiveFleet() {
        List<Trip> activeTrips = tripRepository.findByStatus(TripStatus.IN_PROGRESS, PageRequest.of(0, 100)).getContent();
        List<LiveBusLocationDto> list = new ArrayList<>();

        for (Trip trip : activeTrips) {
            if (trip.getBus() != null) {
                try {
                    list.add(getLiveBusLocation(trip.getBus().getId()));
                } catch (Exception e) {
                    log.debug("Fleet bus tracking error for bus {}: {}", trip.getBus().getId(), e.getMessage());
                }
            }
        }
        return list;
    }

    public List<BusLocationHistoryResponse> getBusHistory(UUID busId, int limit) {
        int max = Math.min(Math.max(limit, 1), 500);
        List<BusLocation> history = busLocationRepository.findByBusIdOrderByRecordedAtDesc(busId, PageRequest.of(0, max));

        return history.stream().map(h -> new BusLocationHistoryResponse(
                h.getId(),
                h.getBusId(),
                h.getTripId(),
                h.getLatitude(),
                h.getLongitude(),
                h.getSpeed(),
                h.getBearing(),
                h.getAccuracy(),
                h.getRecordedAt()
        )).collect(Collectors.toList());
    }

    public List<BusLocationHistoryResponse> getTripTrajectory(UUID tripId) {
        List<BusLocation> trajectory = busLocationRepository.findByTripIdOrderByRecordedAtAsc(tripId);

        return trajectory.stream().map(h -> new BusLocationHistoryResponse(
                h.getId(),
                h.getBusId(),
                h.getTripId(),
                h.getLatitude(),
                h.getLongitude(),
                h.getSpeed(),
                h.getBearing(),
                h.getAccuracy(),
                h.getRecordedAt()
        )).collect(Collectors.toList());
    }

    private void cacheLocationInRedis(LiveBusLocationDto dto) {
        if (dto.getBusId() == null) return;
        try {
            String key = REDIS_BUS_LOCATION_PREFIX + dto.getBusId();
            redisTemplate.opsForValue().set(key, dto, CACHE_TTL);
        } catch (Exception e) {
            log.warn("Redis write failed for bus {}: {}", dto.getBusId(), e.getMessage());
        }
    }

    private void broadcastLocation(LiveBusLocationDto dto) {
        try {
            // Bus-specific channel
            messagingTemplate.convertAndSend("/topic/tracking/bus/" + dto.getBusId(), dto);

            // Route-specific channel
            if (dto.getRouteId() != null) {
                messagingTemplate.convertAndSend("/topic/tracking/route/" + dto.getRouteId(), dto);
            }

            // Global Fleet monitoring channel
            messagingTemplate.convertAndSend("/topic/tracking/fleet", dto);
        } catch (Exception e) {
            log.warn("WebSocket broadcast failed for bus {}: {}", dto.getBusId(), e.getMessage());
        }
    }
}
