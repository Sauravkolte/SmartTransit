package com.smarttransit.repository;

import com.smarttransit.entity.AssignmentStatus;
import com.smarttransit.entity.DriverAssignment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DriverAssignmentRepository extends JpaRepository<DriverAssignment, UUID> {

    Page<DriverAssignment> findByStatus(AssignmentStatus status, Pageable pageable);

    List<DriverAssignment> findByDriverIdAndStatus(UUID driverId, AssignmentStatus status);

    Optional<DriverAssignment> findFirstByDriverIdAndStatusAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
            UUID driverId, AssignmentStatus status, LocalDate today1, LocalDate today2);

    List<DriverAssignment> findByRouteIdAndStatus(UUID routeId, AssignmentStatus status);

    boolean existsByDriverIdAndStatus(UUID driverId, AssignmentStatus status);
}
