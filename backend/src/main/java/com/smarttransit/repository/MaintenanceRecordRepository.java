package com.smarttransit.repository;

import com.smarttransit.entity.MaintenanceRecord;
import com.smarttransit.entity.MaintenanceStatus;
import com.smarttransit.entity.MaintenanceType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface MaintenanceRecordRepository extends JpaRepository<MaintenanceRecord, UUID> {

    Page<MaintenanceRecord> findByBusIdOrderByScheduledDateDesc(UUID busId, Pageable pageable);

    Page<MaintenanceRecord> findByStatusOrderByScheduledDateDesc(MaintenanceStatus status, Pageable pageable);

    Page<MaintenanceRecord> findByMaintenanceTypeOrderByScheduledDateDesc(MaintenanceType maintenanceType, Pageable pageable);

    List<MaintenanceRecord> findByBusIdOrderByCreatedAtDesc(UUID busId);

    Page<MaintenanceRecord> findByScheduledDateBetween(LocalDate startDate, LocalDate endDate, Pageable pageable);
}
