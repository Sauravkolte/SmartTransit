package com.smarttransit.trip.service;

import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.*;
import com.smarttransit.exception.BadRequestException;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.*;
import com.smarttransit.trip.dto.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class TripService {

    private final TripRepository tripRepository;
    private final BusRepository busRepository;
    private final DriverRepository driverRepository;
    private final RouteRepository routeRepository;
    private final DriverAssignmentRepository driverAssignmentRepository;
    private final BusAssignmentRepository busAssignmentRepository;

    public TripService(TripRepository tripRepository,
                       BusRepository busRepository,
                       DriverRepository driverRepository,
                       RouteRepository routeRepository,
                       DriverAssignmentRepository driverAssignmentRepository,
                       BusAssignmentRepository busAssignmentRepository) {
        this.tripRepository = tripRepository;
        this.busRepository = busRepository;
        this.driverRepository = driverRepository;
        this.routeRepository = routeRepository;
        this.driverAssignmentRepository = driverAssignmentRepository;
        this.busAssignmentRepository = busAssignmentRepository;
    }

    @Transactional(readOnly = true)
    public PagedResponse<TripResponse> getTrips(TripStatus status, UUID routeId, UUID busId, UUID driverId, Pageable pageable) {
        Page<Trip> page = tripRepository.filterTrips(status, routeId, busId, driverId, pageable);
        return PagedResponse.of(page.map(TripResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public TripResponse getTripById(UUID id) {
        Trip trip = findTrip(id);
        return TripResponse.fromEntity(trip);
    }

    @Transactional(readOnly = true)
    public List<TripResponse> getUpcomingTripsForRoute(UUID routeId) {
        return tripRepository.findUpcomingTripsForRoute(routeId).stream()
                .map(TripResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TripResponse> getDriverTrips(UUID driverUserId, List<TripStatus> statuses) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(driverUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "userId", driverUserId));

        List<Trip> trips;
        if (statuses != null && !statuses.isEmpty()) {
            trips = tripRepository.findByDriverIdAndStatusIn(driver.getId(), statuses);
        } else {
            trips = tripRepository.findByDriverId(driver.getId(), Pageable.unpaged()).getContent();
        }

        return trips.stream()
                .map(TripResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public TripResponse createTrip(CreateTripRequest request) {
        Bus bus = busRepository.findByIdAndDeletedFalse(request.getBusId())
                .orElseThrow(() -> new ResourceNotFoundException("Bus", "id", request.getBusId()));

        Driver driver = driverRepository.findByIdAndDeletedFalse(request.getDriverId())
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "id", request.getDriverId()));

        Route route = routeRepository.findByIdAndDeletedFalse(request.getRouteId())
                .orElseThrow(() -> new ResourceNotFoundException("Route", "id", request.getRouteId()));

        if (bus.getStatus() == BusStatus.BREAKDOWN || bus.getStatus() == BusStatus.MAINTENANCE) {
            throw new BadRequestException("Bus is currently in " + bus.getStatus() + " and cannot be scheduled");
        }

        if (driver.getStatus() == DriverStatus.SUSPENDED) {
            throw new BadRequestException("Driver is suspended and cannot be scheduled");
        }

        // Conflict check: driver or bus currently in progress
        if (tripRepository.findFirstByDriverIdAndStatus(driver.getId(), TripStatus.IN_PROGRESS).isPresent()) {
            throw new BadRequestException("Driver already has an active trip currently IN_PROGRESS");
        }
        if (tripRepository.findFirstByBusIdAndStatus(bus.getId(), TripStatus.IN_PROGRESS).isPresent()) {
            throw new BadRequestException("Bus is already in service on a trip currently IN_PROGRESS");
        }

        Trip trip = new Trip();
        trip.setBus(bus);
        trip.setDriver(driver);
        trip.setRoute(route);
        trip.setStatus(TripStatus.SCHEDULED);
        trip.setScheduledStartTime(request.getScheduledStartTime());
        trip.setNotes(request.getNotes());

        Trip savedTrip = tripRepository.save(trip);
        return TripResponse.fromEntity(savedTrip);
    }

    @Transactional
    public TripResponse updateTrip(UUID id, UpdateTripRequest request) {
        Trip trip = findTrip(id);

        if (trip.getStatus() == TripStatus.COMPLETED || trip.getStatus() == TripStatus.CANCELLED) {
            throw new BadRequestException("Cannot modify a completed or cancelled trip");
        }

        if (request.getBusId() != null) {
            Bus bus = busRepository.findByIdAndDeletedFalse(request.getBusId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bus", "id", request.getBusId()));
            trip.setBus(bus);
        }

        if (request.getDriverId() != null) {
            Driver driver = driverRepository.findByIdAndDeletedFalse(request.getDriverId())
                    .orElseThrow(() -> new ResourceNotFoundException("Driver", "id", request.getDriverId()));
            trip.setDriver(driver);
        }

        if (request.getRouteId() != null) {
            Route route = routeRepository.findByIdAndDeletedFalse(request.getRouteId())
                    .orElseThrow(() -> new ResourceNotFoundException("Route", "id", request.getRouteId()));
            trip.setRoute(route);
        }

        if (request.getScheduledStartTime() != null) {
            trip.setScheduledStartTime(request.getScheduledStartTime());
        }

        if (request.getNotes() != null) {
            trip.setNotes(request.getNotes());
        }

        return TripResponse.fromEntity(tripRepository.save(trip));
    }

    @Transactional
    public TripResponse updateTripStatus(UUID id, TripStatusUpdateRequest request) {
        Trip trip = findTrip(id);
        applyStatusTransition(trip, request.getStatus(), request.getLatitude(), request.getLongitude(),
                request.getDistanceTravelledKm(), request.getPassengerCount(), request.getDelayMinutes(), request.getNotes());
        return TripResponse.fromEntity(tripRepository.save(trip));
    }

    @Transactional
    public TripResponse driverStartTrip(UUID driverUserId, UUID tripId, DriverTripActionRequest request) {
        Trip trip = findDriverTrip(driverUserId, tripId);
        applyStatusTransition(trip, TripStatus.IN_PROGRESS, request.getLatitude(), request.getLongitude(),
                request.getDistanceTravelledKm(), request.getPassengerCount(), request.getDelayMinutes(), request.getNotes());
        return TripResponse.fromEntity(tripRepository.save(trip));
    }

    @Transactional
    public TripResponse driverPauseTrip(UUID driverUserId, UUID tripId, DriverTripActionRequest request) {
        Trip trip = findDriverTrip(driverUserId, tripId);
        applyStatusTransition(trip, TripStatus.PAUSED, request.getLatitude(), request.getLongitude(),
                request.getDistanceTravelledKm(), request.getPassengerCount(), request.getDelayMinutes(), request.getNotes());
        return TripResponse.fromEntity(tripRepository.save(trip));
    }

    @Transactional
    public TripResponse driverResumeTrip(UUID driverUserId, UUID tripId, DriverTripActionRequest request) {
        Trip trip = findDriverTrip(driverUserId, tripId);
        applyStatusTransition(trip, TripStatus.IN_PROGRESS, request.getLatitude(), request.getLongitude(),
                request.getDistanceTravelledKm(), request.getPassengerCount(), request.getDelayMinutes(), request.getNotes());
        return TripResponse.fromEntity(tripRepository.save(trip));
    }

    @Transactional
    public TripResponse driverCompleteTrip(UUID driverUserId, UUID tripId, DriverTripActionRequest request) {
        Trip trip = findDriverTrip(driverUserId, tripId);
        applyStatusTransition(trip, TripStatus.COMPLETED, request.getLatitude(), request.getLongitude(),
                request.getDistanceTravelledKm(), request.getPassengerCount(), request.getDelayMinutes(), request.getNotes());
        return TripResponse.fromEntity(tripRepository.save(trip));
    }

    @Transactional
    public TripResponse cancelTrip(UUID id, String reason) {
        Trip trip = findTrip(id);
        if (trip.getStatus() == TripStatus.COMPLETED) {
            throw new BadRequestException("Cannot cancel an already completed trip");
        }
        trip.setStatus(TripStatus.CANCELLED);
        if (reason != null && !reason.isBlank()) {
            trip.setNotes((trip.getNotes() != null ? trip.getNotes() + "; " : "") + "Cancelled: " + reason);
        }
        if (trip.getDriver() != null) {
            trip.getDriver().setStatus(DriverStatus.AVAILABLE);
            driverRepository.save(trip.getDriver());
        }
        return TripResponse.fromEntity(tripRepository.save(trip));
    }

    // --- Assignment and Shift Scheduling ---

    @Transactional
    public AssignmentResponse createDriverAssignment(CreateDriverAssignmentRequest request, User admin) {
        Driver driver = driverRepository.findByIdAndDeletedFalse(request.getDriverId())
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "id", request.getDriverId()));

        Bus bus = null;
        if (request.getBusId() != null) {
            bus = busRepository.findByIdAndDeletedFalse(request.getBusId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bus", "id", request.getBusId()));
        }

        Route route = null;
        if (request.getRouteId() != null) {
            route = routeRepository.findByIdAndDeletedFalse(request.getRouteId())
                    .orElseThrow(() -> new ResourceNotFoundException("Route", "id", request.getRouteId()));
        }

        DriverAssignment da = new DriverAssignment();
        da.setDriver(driver);
        da.setBus(bus);
        da.setRoute(route);
        da.setStartDate(request.getStartDate());
        da.setEndDate(request.getEndDate());
        da.setStatus(AssignmentStatus.ACTIVE);
        da.setAssignedBy(admin);
        da.setNotes(request.getNotes());

        return AssignmentResponse.fromDriverAssignment(driverAssignmentRepository.save(da));
    }

    @Transactional(readOnly = true)
    public PagedResponse<AssignmentResponse> getDriverAssignments(AssignmentStatus status, Pageable pageable) {
        Page<DriverAssignment> page = driverAssignmentRepository.findByStatus(status != null ? status : AssignmentStatus.ACTIVE, pageable);
        return PagedResponse.of(page.map(AssignmentResponse::fromDriverAssignment));
    }

    @Transactional
    public AssignmentResponse createBusAssignment(CreateBusAssignmentRequest request, User admin) {
        Bus bus = busRepository.findByIdAndDeletedFalse(request.getBusId())
                .orElseThrow(() -> new ResourceNotFoundException("Bus", "id", request.getBusId()));

        Route route = routeRepository.findByIdAndDeletedFalse(request.getRouteId())
                .orElseThrow(() -> new ResourceNotFoundException("Route", "id", request.getRouteId()));

        BusAssignment ba = new BusAssignment();
        ba.setBus(bus);
        ba.setRoute(route);
        ba.setStartDate(request.getStartDate());
        ba.setEndDate(request.getEndDate());
        ba.setStatus(AssignmentStatus.ACTIVE);
        ba.setAssignedBy(admin);

        return AssignmentResponse.fromBusAssignment(busAssignmentRepository.save(ba));
    }

    @Transactional(readOnly = true)
    public PagedResponse<AssignmentResponse> getBusAssignments(AssignmentStatus status, Pageable pageable) {
        Page<BusAssignment> page = busAssignmentRepository.findByStatus(status != null ? status : AssignmentStatus.ACTIVE, pageable);
        return PagedResponse.of(page.map(AssignmentResponse::fromBusAssignment));
    }

    private void applyStatusTransition(Trip trip, TripStatus newStatus, java.math.BigDecimal lat, java.math.BigDecimal lon,
                                       java.math.BigDecimal distance, Integer passengers, Integer delay, String notes) {
        if (trip.getStatus() == TripStatus.COMPLETED || trip.getStatus() == TripStatus.CANCELLED) {
            throw new BadRequestException("Trip has already concluded in status " + trip.getStatus());
        }

        if (newStatus == TripStatus.IN_PROGRESS) {
            if (trip.getActualStartTime() == null) {
                trip.setActualStartTime(LocalDateTime.now());
            }
            if (lat != null) trip.setStartLatitude(lat);
            if (lon != null) trip.setStartLongitude(lon);

            if (trip.getDriver() != null) {
                trip.getDriver().setStatus(DriverStatus.ON_TRIP);
                driverRepository.save(trip.getDriver());
            }
            if (trip.getBus() != null) {
                trip.getBus().setStatus(BusStatus.ACTIVE);
                busRepository.save(trip.getBus());
            }
        } else if (newStatus == TripStatus.COMPLETED) {
            trip.setActualEndTime(LocalDateTime.now());
            if (lat != null) trip.setEndLatitude(lat);
            if (lon != null) trip.setEndLongitude(lon);

            if (trip.getActualStartTime() != null) {
                long duration = Duration.between(trip.getActualStartTime(), trip.getActualEndTime()).toMinutes();
                trip.setDurationMinutes((int) duration);
            }

            if (trip.getDriver() != null) {
                trip.getDriver().setStatus(DriverStatus.AVAILABLE);
                driverRepository.save(trip.getDriver());
            }
        } else if (newStatus == TripStatus.CANCELLED) {
            if (trip.getDriver() != null) {
                trip.getDriver().setStatus(DriverStatus.AVAILABLE);
                driverRepository.save(trip.getDriver());
            }
        }

        trip.setStatus(newStatus);
        if (distance != null) trip.setDistanceTravelledKm(distance);
        if (passengers != null) trip.setPassengerCount(passengers);
        if (delay != null) trip.setDelayMinutes(delay);
        if (notes != null) trip.setNotes(notes);
    }

    private Trip findTrip(UUID id) {
        return tripRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Trip", "id", id));
    }

    private Trip findDriverTrip(UUID driverUserId, UUID tripId) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(driverUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "userId", driverUserId));

        Trip trip = findTrip(tripId);
        if (!trip.getDriver().getId().equals(driver.getId())) {
            throw new BadRequestException("Trip is not assigned to the authenticated driver");
        }
        return trip;
    }
}
