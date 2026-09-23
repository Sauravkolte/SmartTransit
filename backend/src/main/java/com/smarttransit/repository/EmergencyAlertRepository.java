package com.smarttransit.repository;

import com.smarttransit.entity.AlertSeverity;
import com.smarttransit.entity.AlertType;
import com.smarttransit.entity.EmergencyAlert;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface EmergencyAlertRepository extends JpaRepository<EmergencyAlert, UUID> {

    Page<EmergencyAlert> findByResolvedFalseOrderByCreatedAtDesc(Pageable pageable);

    Page<EmergencyAlert> findByResolvedOrderByCreatedAtDesc(boolean resolved, Pageable pageable);

    Page<EmergencyAlert> findBySeverityOrderByCreatedAtDesc(AlertSeverity severity, Pageable pageable);

    Page<EmergencyAlert> findByAlertTypeOrderByCreatedAtDesc(AlertType alertType, Pageable pageable);

    Page<EmergencyAlert> findByBusIdOrderByCreatedAtDesc(UUID busId, Pageable pageable);

    Page<EmergencyAlert> findByDriverIdOrderByCreatedAtDesc(UUID driverId, Pageable pageable);

    List<EmergencyAlert> findByDriverIdOrderByCreatedAtDesc(UUID driverId);

    long countByResolvedFalse();

    long countByResolved(boolean resolved);

    long countBySeverity(AlertSeverity severity);

    long countByAlertType(AlertType alertType);
}
