package com.smarttransit.alert.service;

import com.smarttransit.alert.dto.CreateEmergencyAlertRequest;
import com.smarttransit.alert.dto.EmergencyAlertResponse;
import com.smarttransit.alert.dto.ResolveAlertRequest;
import com.smarttransit.entity.*;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AlertService {

    private static final Logger log = LoggerFactory.getLogger(AlertService.class);

    private final EmergencyAlertRepository emergencyAlertRepository;
    private final BusRepository busRepository;
    private final DriverRepository driverRepository;
    private final TripRepository tripRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public AlertService(EmergencyAlertRepository emergencyAlertRepository,
                        BusRepository busRepository,
                        DriverRepository driverRepository,
                        TripRepository tripRepository,
                        UserRepository userRepository,
                        SimpMessagingTemplate messagingTemplate) {
        this.emergencyAlertRepository = emergencyAlertRepository;
        this.busRepository = busRepository;
        this.driverRepository = driverRepository;
        this.tripRepository = tripRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public EmergencyAlertResponse raiseAlert(UUID authenticatedUserId, CreateEmergencyAlertRequest request) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(authenticatedUserId).orElse(null);

        Trip trip = null;
        if (request.getTripId() != null) {
            trip = tripRepository.findById(request.getTripId()).orElse(null);
        } else if (driver != null) {
            trip = tripRepository.findFirstByDriverIdAndStatus(driver.getId(), TripStatus.IN_PROGRESS).orElse(null);
        }

        Bus bus = null;
        UUID busId = request.getBusId();
        if (busId != null) {
            bus = busRepository.findByIdAndDeletedFalse(busId).orElse(null);
        } else if (trip != null && trip.getBus() != null) {
            bus = trip.getBus();
        } else if (driver != null && driver.getAssignedBus() != null) {
            bus = driver.getAssignedBus();
        }

        BigDecimal lat = request.getLatitude();
        BigDecimal lon = request.getLongitude();
        BigDecimal speed = request.getSpeedAtAlert();

        if (lat == null && bus != null) {
            lat = bus.getCurrentLatitude();
            lon = bus.getCurrentLongitude();
            speed = bus.getCurrentSpeed();
        }

        EmergencyAlert alert = new EmergencyAlert(
                bus,
                driver,
                trip,
                request.getAlertType(),
                request.getSeverity(),
                request.getDescription(),
                lat,
                lon,
                speed
        );

        EmergencyAlert saved = emergencyAlertRepository.save(alert);
        EmergencyAlertResponse response = mapToResponse(saved);

        // Instantaneous WebSocket STOMP broadcasting to dispatchers
        broadcastEmergencyAlert(response);

        log.warn("EMERGENCY ALERT RAISED: Type={}, Severity={}, Bus={}, Driver={}",
                alert.getAlertType(), alert.getSeverity(),
                bus != null ? bus.getBusNumber() : "N/A",
                driver != null ? driver.getUser().getName() : "N/A");

        return response;
    }

    @Transactional
    public EmergencyAlertResponse resolveAlert(UUID resolverUserId, UUID alertId, ResolveAlertRequest request) {
        EmergencyAlert alert = emergencyAlertRepository.findById(alertId)
                .orElseThrow(() -> new ResourceNotFoundException("Emergency alert not found with ID: " + alertId));

        User resolver = userRepository.findByIdAndDeletedFalse(resolverUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + resolverUserId));

        alert.setResolved(true);
        alert.setResolvedBy(resolver);
        alert.setResolvedAt(LocalDateTime.now());
        alert.setResolutionNotes(request.getResolutionNotes());

        EmergencyAlert updated = emergencyAlertRepository.save(alert);
        EmergencyAlertResponse response = mapToResponse(updated);

        // Broadcast resolution update
        broadcastEmergencyAlert(response);

        log.info("Emergency alert {} marked RESOLVED by {}", alertId, resolver.getName());
        return response;
    }

    @Transactional(readOnly = true)
    public Page<EmergencyAlertResponse> getActiveAlerts(Pageable pageable) {
        return emergencyAlertRepository.findByResolvedFalseOrderByCreatedAtDesc(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<EmergencyAlertResponse> getAllAlerts(Pageable pageable, Boolean resolved, AlertSeverity severity, UUID busId) {
        Page<EmergencyAlert> page;
        if (busId != null) {
            page = emergencyAlertRepository.findByBusIdOrderByCreatedAtDesc(busId, pageable);
        } else if (resolved != null) {
            page = emergencyAlertRepository.findByResolvedOrderByCreatedAtDesc(resolved, pageable);
        } else if (severity != null) {
            page = emergencyAlertRepository.findBySeverityOrderByCreatedAtDesc(severity, pageable);
        } else {
            page = emergencyAlertRepository.findAll(pageable);
        }
        return page.map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public EmergencyAlertResponse getAlertById(UUID id) {
        EmergencyAlert alert = emergencyAlertRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Emergency alert not found with ID: " + id));
        return mapToResponse(alert);
    }

    @Transactional(readOnly = true)
    public List<EmergencyAlertResponse> getDriverAlerts(UUID driverUserId) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(driverUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver profile not found for user ID: " + driverUserId));

        return emergencyAlertRepository.findByDriverIdOrderByCreatedAtDesc(driver.getId()).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public long countUnresolvedAlerts() {
        return emergencyAlertRepository.countByResolvedFalse();
    }

    @Transactional
    public void deleteAlert(UUID id) {
        emergencyAlertRepository.deleteById(id);
    }

    private void broadcastEmergencyAlert(EmergencyAlertResponse alertResponse) {
        try {
            // General emergency stream for dispatchers
            messagingTemplate.convertAndSend("/topic/alerts/emergency", alertResponse);

            // Bus-specific stream
            if (alertResponse.getBusId() != null) {
                messagingTemplate.convertAndSend("/topic/alerts/bus/" + alertResponse.getBusId(), alertResponse);
            }
        } catch (Exception e) {
            log.warn("Failed to broadcast emergency alert via WebSocket: {}", e.getMessage());
        }
    }

    private EmergencyAlertResponse mapToResponse(EmergencyAlert a) {
        return new EmergencyAlertResponse(
                a.getId(),
                a.getBus() != null ? a.getBus().getId() : null,
                a.getBus() != null ? a.getBus().getBusNumber() : null,
                a.getBus() != null ? a.getBus().getRegistrationNumber() : null,
                a.getDriver() != null ? a.getDriver().getId() : null,
                (a.getDriver() != null && a.getDriver().getUser() != null) ? a.getDriver().getUser().getName() : null,
                a.getTrip() != null ? a.getTrip().getId() : null,
                (a.getTrip() != null && a.getTrip().getRoute() != null) ? a.getTrip().getRoute().getRouteNumber() : null,
                a.getAlertType(),
                a.getSeverity(),
                a.getDescription(),
                a.getLatitude(),
                a.getLongitude(),
                a.getSpeedAtAlert(),
                a.isResolved(),
                a.getResolvedBy() != null ? a.getResolvedBy().getId() : null,
                a.getResolvedBy() != null ? a.getResolvedBy().getName() : null,
                a.getResolvedAt(),
                a.getResolutionNotes(),
                a.getCreatedAt()
        );
    }
}
