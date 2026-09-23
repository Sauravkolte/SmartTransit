package com.smarttransit.repository;

import com.smarttransit.entity.AssignmentStatus;
import com.smarttransit.entity.BusAssignment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BusAssignmentRepository extends JpaRepository<BusAssignment, UUID> {

    Page<BusAssignment> findByStatus(AssignmentStatus status, Pageable pageable);

    List<BusAssignment> findByRouteIdAndStatus(UUID routeId, AssignmentStatus status);

    Optional<BusAssignment> findFirstByBusIdAndStatus(UUID busId, AssignmentStatus status);

    boolean existsByBusIdAndStatus(UUID busId, AssignmentStatus status);
}
