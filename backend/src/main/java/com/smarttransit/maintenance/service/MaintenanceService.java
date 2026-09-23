package com.smarttransit.maintenance.service;

import com.smarttransit.entity.*;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.maintenance.dto.CreateMaintenanceRequest;
import com.smarttransit.maintenance.dto.MaintenanceRecordResponse;
import com.smarttransit.maintenance.dto.UpdateMaintenanceRequest;
import com.smarttransit.repository.BusRepository;
import com.smarttransit.repository.MaintenanceRecordRepository;
import com.smarttransit.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class MaintenanceService {

    private static final Logger log = LoggerFactory.getLogger(MaintenanceService.class);

    private final MaintenanceRecordRepository maintenanceRecordRepository;
    private final BusRepository busRepository;
    private final UserRepository userRepository;

    public MaintenanceService(MaintenanceRecordRepository maintenanceRecordRepository,
                              BusRepository busRepository,
                              UserRepository userRepository) {
        this.maintenanceRecordRepository = maintenanceRecordRepository;
        this.busRepository = busRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public MaintenanceRecordResponse scheduleMaintenance(UUID creatorUserId, CreateMaintenanceRequest request) {
        Bus bus = busRepository.findByIdAndDeletedFalse(request.getBusId())
                .orElseThrow(() -> new ResourceNotFoundException("Bus not found with ID: " + request.getBusId()));

        User creator = null;
        if (creatorUserId != null) {
            creator = userRepository.findByIdAndDeletedFalse(creatorUserId).orElse(null);
        }

        MaintenanceRecord record = new MaintenanceRecord(
                bus,
                request.getMaintenanceType(),
                request.getDescription(),
                request.getScheduledDate() != null ? request.getScheduledDate() : LocalDate.now(),
                request.getCost(),
                request.getMechanicName(),
                request.getMechanicContact(),
                request.getStatus() != null ? request.getStatus() : MaintenanceStatus.SCHEDULED,
                request.getNextMaintenanceDate(),
                request.getOdometerReading(),
                request.getNotes(),
                creator
        );

        // If maintenance is immediately IN_PROGRESS, place bus in MAINTENANCE status
        if (record.getStatus() == MaintenanceStatus.IN_PROGRESS) {
            bus.setStatus(BusStatus.MAINTENANCE);
            busRepository.save(bus);
        }

        MaintenanceRecord saved = maintenanceRecordRepository.save(record);
        log.info("Scheduled maintenance for bus {} ({}) with type {}", bus.getBusNumber(), bus.getId(), record.getMaintenanceType());
        return mapToResponse(saved);
    }

    @Transactional
    public MaintenanceRecordResponse updateMaintenance(UUID recordId, UpdateMaintenanceRequest request) {
        MaintenanceRecord record = maintenanceRecordRepository.findById(recordId)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance record not found with ID: " + recordId));

        if (request.getMaintenanceType() != null) {
            record.setMaintenanceType(request.getMaintenanceType());
        }
        if (request.getDescription() != null) {
            record.setDescription(request.getDescription());
        }
        if (request.getScheduledDate() != null) {
            record.setScheduledDate(request.getScheduledDate());
        }
        if (request.getCompletedDate() != null) {
            record.setCompletedDate(request.getCompletedDate());
        }
        if (request.getCost() != null) {
            record.setCost(request.getCost());
        }
        if (request.getMechanicName() != null) {
            record.setMechanicName(request.getMechanicName());
        }
        if (request.getMechanicContact() != null) {
            record.setMechanicContact(request.getMechanicContact());
        }
        if (request.getNextMaintenanceDate() != null) {
            record.setNextMaintenanceDate(request.getNextMaintenanceDate());
        }
        if (request.getOdometerReading() != null) {
            record.setOdometerReading(request.getOdometerReading());
        }
        if (request.getNotes() != null) {
            record.setNotes(request.getNotes());
        }

        if (request.getStatus() != null && request.getStatus() != record.getStatus()) {
            record.setStatus(request.getStatus());
            Bus bus = record.getBus();

            if (request.getStatus() == MaintenanceStatus.IN_PROGRESS) {
                bus.setStatus(BusStatus.MAINTENANCE);
                busRepository.save(bus);
            } else if (request.getStatus() == MaintenanceStatus.COMPLETED) {
                if (record.getCompletedDate() == null) {
                    record.setCompletedDate(LocalDate.now());
                }
                // Return bus to ACTIVE service
                if (bus.getStatus() == BusStatus.MAINTENANCE) {
                    bus.setStatus(BusStatus.ACTIVE);
                    busRepository.save(bus);
                }
            } else if (request.getStatus() == MaintenanceStatus.CANCELLED) {
                if (bus.getStatus() == BusStatus.MAINTENANCE) {
                    bus.setStatus(BusStatus.ACTIVE);
                    busRepository.save(bus);
                }
            }
        }

        record.setUpdatedAt(LocalDateTime.now());
        MaintenanceRecord updated = maintenanceRecordRepository.save(record);
        return mapToResponse(updated);
    }

    @Transactional(readOnly = true)
    public MaintenanceRecordResponse getMaintenanceRecord(UUID id) {
        MaintenanceRecord record = maintenanceRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance record not found with ID: " + id));
        return mapToResponse(record);
    }

    @Transactional(readOnly = true)
    public Page<MaintenanceRecordResponse> getAllRecords(Pageable pageable, MaintenanceStatus status, UUID busId) {
        Page<MaintenanceRecord> records;
        if (busId != null) {
            records = maintenanceRecordRepository.findByBusIdOrderByScheduledDateDesc(busId, pageable);
        } else if (status != null) {
            records = maintenanceRecordRepository.findByStatusOrderByScheduledDateDesc(status, pageable);
        } else {
            records = maintenanceRecordRepository.findAll(pageable);
        }
        return records.map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public Page<MaintenanceRecordResponse> getBusMaintenanceHistory(UUID busId, Pageable pageable) {
        if (!busRepository.existsById(busId)) {
            throw new ResourceNotFoundException("Bus not found with ID: " + busId);
        }
        return maintenanceRecordRepository.findByBusIdOrderByScheduledDateDesc(busId, pageable).map(this::mapToResponse);
    }

    private MaintenanceRecordResponse mapToResponse(MaintenanceRecord r) {
        return new MaintenanceRecordResponse(
                r.getId(),
                r.getBus() != null ? r.getBus().getId() : null,
                r.getBus() != null ? r.getBus().getBusNumber() : null,
                r.getBus() != null ? r.getBus().getRegistrationNumber() : null,
                r.getMaintenanceType(),
                r.getDescription(),
                r.getScheduledDate(),
                r.getCompletedDate(),
                r.getCost(),
                r.getMechanicName(),
                r.getMechanicContact(),
                r.getStatus(),
                r.getNextMaintenanceDate(),
                r.getOdometerReading(),
                r.getNotes(),
                r.getCreatedBy() != null ? r.getCreatedBy().getId() : null,
                r.getCreatedBy() != null ? r.getCreatedBy().getName() : null,
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }
}
