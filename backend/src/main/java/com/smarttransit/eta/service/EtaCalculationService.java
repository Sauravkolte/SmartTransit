package com.smarttransit.eta.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.entity.*;
import com.smarttransit.eta.dto.*;
import com.smarttransit.eta.util.GeoUtils;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class EtaCalculationService {

    private static final Logger log = LoggerFactory.getLogger(EtaCalculationService.class);
    private static final String REDIS_TRIP_ETA_PREFIX = "smarttransit:eta:trip:";
    private static final String REDIS_STOP_ETA_PREFIX = "smarttransit:eta:stop:";
    private static final Duration ETA_CACHE_TTL = Duration.ofMinutes(5);

    private static final double DEFAULT_CITY_SPEED_KMH = 25.0;
    private static final double DWELL_TIME_MINUTES = 0.75; // 45 seconds per intermediate stop
    private static final double GEOFENCE_RADIUS_METERS = 100.0;

    private final TripRepository tripRepository;
    private final BusRepository busRepository;
    private final RouteStopRepository routeStopRepository;
    private final StopRepository stopRepository;
    private final RedisTemplate<String, Object> redisTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;

    public EtaCalculationService(TripRepository tripRepository,
                                 BusRepository busRepository,
                                 RouteStopRepository routeStopRepository,
                                 StopRepository stopRepository,
                                 RedisTemplate<String, Object> redisTemplate,
                                 SimpMessagingTemplate messagingTemplate,
                                 ObjectMapper objectMapper) {
        this.tripRepository = tripRepository;
        this.busRepository = busRepository;
        this.routeStopRepository = routeStopRepository;
        this.stopRepository = stopRepository;
        this.redisTemplate = redisTemplate;
        this.messagingTemplate = messagingTemplate;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public TripEtaResponse calculateTripEta(UUID tripId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found with ID: " + tripId));

        if (trip.getRoute() == null || trip.getBus() == null) {
            throw new IllegalStateException("Trip must have assigned route and bus to calculate ETA");
        }

        Bus bus = trip.getBus();
        Route route = trip.getRoute();
        List<RouteStop> routeStops = routeStopRepository.findByRouteIdOrderBySequenceNumberAsc(route.getId());

        if (routeStops.isEmpty()) {
            return new TripEtaResponse(trip.getId(), bus.getId(), bus.getBusNumber(), bus.getRegistrationNumber(),
                    route.getId(), route.getRouteNumber(), route.getRouteName(),
                    BigDecimal.ZERO, 0, null, Collections.emptyList(), LocalDateTime.now());
        }

        BigDecimal busLat = bus.getCurrentLatitude();
        BigDecimal busLon = bus.getCurrentLongitude();
        BigDecimal busSpeed = bus.getCurrentSpeed() != null ? bus.getCurrentSpeed() : BigDecimal.ZERO;
        LocalDateTime now = LocalDateTime.now();

        // Effective speed with smoothing
        double effectiveSpeed = DEFAULT_CITY_SPEED_KMH;
        if (busSpeed.compareTo(BigDecimal.valueOf(5.0)) > 0) {
            effectiveSpeed = (0.7 * busSpeed.doubleValue()) + (0.3 * DEFAULT_CITY_SPEED_KMH);
        }

        // 1. Progression: Identify the next stop along the route
        int nextStopIndex = 0;
        if (busLat != null && busLon != null) {
            // Find closest stop
            int closestIndex = 0;
            double minDistance = Double.MAX_VALUE;
            for (int i = 0; i < routeStops.size(); i++) {
                Stop s = routeStops.get(i).getStop();
                double d = GeoUtils.calculateDistanceKm(busLat, busLon, s.getLatitude(), s.getLongitude());
                if (d < minDistance) {
                    minDistance = d;
                    closestIndex = i;
                }
            }

            // Check if bus is within geofence of closest stop
            Stop closestStop = routeStops.get(closestIndex).getStop();
            boolean isAtClosestStop = GeoUtils.isWithinGeofence(busLat, busLon, closestStop.getLatitude(), closestStop.getLongitude(), GEOFENCE_RADIUS_METERS);

            if (isAtClosestStop) {
                nextStopIndex = closestIndex;
            } else {
                // Determine whether bus is approaching closestIndex or already heading to closestIndex + 1
                if (closestIndex < routeStops.size() - 1) {
                    Stop nextCandidate = routeStops.get(closestIndex + 1).getStop();
                    double distToNext = GeoUtils.calculateDistanceKm(busLat, busLon, nextCandidate.getLatitude(), nextCandidate.getLongitude());
                    double stopToStopDist = GeoUtils.calculateDistanceKm(closestStop.getLatitude(), closestStop.getLongitude(), nextCandidate.getLatitude(), nextCandidate.getLongitude());

                    if (distToNext < stopToStopDist) {
                        nextStopIndex = closestIndex + 1;
                    } else {
                        nextStopIndex = closestIndex;
                    }
                } else {
                    nextStopIndex = closestIndex;
                }
            }
        }

        // 2. Compute ETAs for all remaining stops from nextStopIndex onward
        List<StopEtaDto> remainingStops = new ArrayList<>();
        double accumulatedDistKm = 0.0;
        int intermediateStopCount = 0;
        int tripDelayMinutes = 0;

        for (int i = nextStopIndex; i < routeStops.size(); i++) {
            RouteStop rs = routeStops.get(i);
            Stop s = rs.getStop();

            double legDistKm;
            if (i == nextStopIndex) {
                if (busLat != null && busLon != null) {
                    legDistKm = GeoUtils.calculateDistanceKm(busLat, busLon, s.getLatitude(), s.getLongitude());
                } else {
                    legDistKm = rs.getDistanceFromStartKm() != null ? rs.getDistanceFromStartKm().doubleValue() : 1.0;
                }
            } else {
                RouteStop prevRs = routeStops.get(i - 1);
                if (rs.getDistanceFromStartKm() != null && prevRs.getDistanceFromStartKm() != null) {
                    legDistKm = Math.max(0.1, rs.getDistanceFromStartKm().doubleValue() - prevRs.getDistanceFromStartKm().doubleValue());
                } else {
                    legDistKm = GeoUtils.calculateDistanceKm(prevRs.getStop().getLatitude(), prevRs.getStop().getLongitude(), s.getLatitude(), s.getLongitude());
                }
                intermediateStopCount++;
            }

            accumulatedDistKm += legDistKm;
            double travelHours = accumulatedDistKm / effectiveSpeed;
            double travelMinutes = (travelHours * 60.0) + (intermediateStopCount * DWELL_TIME_MINUTES);
            int etaMinutes = Math.max(1, (int) Math.round(travelMinutes));

            LocalDateTime estimatedArrival = now.plusMinutes(etaMinutes);

            // Determine status
            String stopStatus;
            if (i == nextStopIndex) {
                boolean atStop = busLat != null && busLon != null &&
                        GeoUtils.isWithinGeofence(busLat, busLon, s.getLatitude(), s.getLongitude(), GEOFENCE_RADIUS_METERS);
                stopStatus = atStop ? "AT_STOP" : (etaMinutes <= 2 ? "APPROACHING" : "EN_ROUTE");
            } else {
                stopStatus = "EN_ROUTE";
            }

            // Calculate delay relative to scheduled arrival if route timetable is set
            if (i == nextStopIndex && rs.getEstimatedTimeFromStartMin() != null && trip.getScheduledStartTime() != null) {
                LocalDateTime scheduledArrival = trip.getScheduledStartTime().plusMinutes(rs.getEstimatedTimeFromStartMin());
                tripDelayMinutes = (int) Math.max(0, Duration.between(scheduledArrival, estimatedArrival).toMinutes());
            }

            StopEtaDto stopEta = new StopEtaDto(
                    s.getId(),
                    s.getStopName(),
                    s.getStopCode(),
                    rs.getSequenceNumber(),
                    BigDecimal.valueOf(accumulatedDistKm).setScale(2, RoundingMode.HALF_UP),
                    etaMinutes,
                    estimatedArrival,
                    stopStatus
            );
            remainingStops.add(stopEta);
        }

        StopEtaDto nextStop = !remainingStops.isEmpty() ? remainingStops.get(0) : null;

        TripEtaResponse response = new TripEtaResponse(
                trip.getId(),
                bus.getId(),
                bus.getBusNumber(),
                bus.getRegistrationNumber(),
                route.getId(),
                route.getRouteNumber(),
                route.getRouteName(),
                busSpeed,
                tripDelayMinutes,
                nextStop,
                remainingStops,
                now
        );

        // 3. Cache in Redis
        cacheTripEtaInRedis(response);

        // 4. Broadcast via WebSocket STOMP
        broadcastTripEta(response);

        return response;
    }

    public TripEtaResponse getTripEta(UUID tripId) {
        String key = REDIS_TRIP_ETA_PREFIX + tripId;
        try {
            Object cached = redisTemplate.opsForValue().get(key);
            if (cached != null) {
                return objectMapper.convertValue(cached, TripEtaResponse.class);
            }
        } catch (Exception e) {
            log.warn("Redis read error for trip ETA {}: {}", tripId, e.getMessage());
        }

        return calculateTripEta(tripId);
    }

    public TripEtaResponse getBusEta(UUID busId) {
        Trip activeTrip = tripRepository.findFirstByBusIdAndStatus(busId, TripStatus.IN_PROGRESS).orElse(null);
        if (activeTrip == null) {
            activeTrip = tripRepository.findFirstByBusIdAndStatus(busId, TripStatus.PAUSED).orElse(null);
        }

        if (activeTrip == null) {
            throw new ResourceNotFoundException("No active trip currently in progress for bus ID: " + busId);
        }

        return getTripEta(activeTrip.getId());
    }

    @Transactional(readOnly = true)
    public StopEtaOverviewResponse calculateStopArrivals(UUID stopId) {
        Stop stop = stopRepository.findByIdAndDeletedFalse(stopId)
                .orElseThrow(() -> new ResourceNotFoundException("Stop not found with ID: " + stopId));

        List<RouteStop> stopRoutes = routeStopRepository.findByStopId(stopId);
        List<StopArrivalDto> arrivals = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (RouteStop rs : stopRoutes) {
            Route route = rs.getRoute();
            if (route == null || route.isDeleted() || route.getStatus() != RouteStatus.ACTIVE) {
                continue;
            }

            List<Trip> activeTrips = tripRepository.findByRouteIdAndStatus(route.getId(), TripStatus.IN_PROGRESS);
            for (Trip trip : activeTrips) {
                try {
                    TripEtaResponse tripEta = calculateTripEta(trip.getId());
                    if (tripEta.getRemainingStops() != null) {
                        for (StopEtaDto target : tripEta.getRemainingStops()) {
                            if (target.getStopId().equals(stopId)) {
                                LocalDateTime scheduledArrival = (rs.getEstimatedTimeFromStartMin() != null && trip.getScheduledStartTime() != null)
                                        ? trip.getScheduledStartTime().plusMinutes(rs.getEstimatedTimeFromStartMin())
                                        : null;

                                StopArrivalDto arrival = new StopArrivalDto(
                                        tripEta.getBusId(),
                                        tripEta.getBusNumber(),
                                        tripEta.getTripId(),
                                        route.getId(),
                                        route.getRouteNumber(),
                                        route.getRouteName(),
                                        target.getEtaMinutes(),
                                        target.getDistanceKm(),
                                        tripEta.getDelayMinutes(),
                                        scheduledArrival,
                                        target.getEstimatedArrivalTime(),
                                        target.getStatus()
                                );
                                arrivals.add(arrival);
                                break;
                            }
                        }
                    }
                } catch (Exception e) {
                    log.debug("Error calculating trip ETA for stop arrival: {}", e.getMessage());
                }
            }
        }

        // Sort by shortest ETA
        arrivals.sort(Comparator.comparingInt(StopArrivalDto::getEtaMinutes));

        StopEtaOverviewResponse response = new StopEtaOverviewResponse(
                stop.getId(),
                stop.getStopName(),
                stop.getStopCode(),
                arrivals,
                now
        );

        // Cache in Redis
        cacheStopEtaInRedis(response);

        // Broadcast to Stop WebSocket subscribers
        broadcastStopEta(response);

        return response;
    }

    @Transactional(readOnly = true)
    public StopEtaOverviewResponse getStopArrivals(UUID stopId) {
        String key = REDIS_STOP_ETA_PREFIX + stopId;
        try {
            Object cached = redisTemplate.opsForValue().get(key);
            if (cached != null) {
                return objectMapper.convertValue(cached, StopEtaOverviewResponse.class);
            }
        } catch (Exception e) {
            log.warn("Redis read error for stop arrivals {}: {}", stopId, e.getMessage());
        }

        return calculateStopArrivals(stopId);
    }

    @Transactional(readOnly = true)
    public List<TripEtaResponse> getRouteEtas(UUID routeId) {
        List<Trip> activeTrips = tripRepository.findByRouteIdAndStatus(routeId, TripStatus.IN_PROGRESS);
        List<TripEtaResponse> results = new ArrayList<>();

        for (Trip trip : activeTrips) {
            try {
                results.add(calculateTripEta(trip.getId()));
            } catch (Exception e) {
                log.debug("Failed to calculate ETA for trip {}: {}", trip.getId(), e.getMessage());
            }
        }
        return results;
    }

    private void cacheTripEtaInRedis(TripEtaResponse response) {
        if (response.getTripId() == null) return;
        try {
            String key = REDIS_TRIP_ETA_PREFIX + response.getTripId();
            redisTemplate.opsForValue().set(key, response, ETA_CACHE_TTL);
        } catch (Exception e) {
            log.warn("Failed caching trip ETA in Redis: {}", e.getMessage());
        }
    }

    private void cacheStopEtaInRedis(StopEtaOverviewResponse response) {
        if (response.getStopId() == null) return;
        try {
            String key = REDIS_STOP_ETA_PREFIX + response.getStopId();
            redisTemplate.opsForValue().set(key, response, ETA_CACHE_TTL);
        } catch (Exception e) {
            log.warn("Failed caching stop ETA in Redis: {}", e.getMessage());
        }
    }

    private void broadcastTripEta(TripEtaResponse response) {
        try {
            messagingTemplate.convertAndSend("/topic/eta/trip/" + response.getTripId(), response);
            if (response.getNextStop() != null) {
                messagingTemplate.convertAndSend("/topic/eta/stop/" + response.getNextStop().getStopId(), response);
            }
        } catch (Exception e) {
            log.warn("WebSocket broadcast failed for trip ETA: {}", e.getMessage());
        }
    }

    private void broadcastStopEta(StopEtaOverviewResponse response) {
        try {
            messagingTemplate.convertAndSend("/topic/eta/stop/" + response.getStopId(), response);
        } catch (Exception e) {
            log.warn("WebSocket broadcast failed for stop ETA: {}", e.getMessage());
        }
    }
}
