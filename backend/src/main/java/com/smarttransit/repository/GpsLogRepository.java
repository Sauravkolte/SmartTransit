package com.smarttransit.repository;

import com.smarttransit.entity.GpsLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface GpsLogRepository extends JpaRepository<GpsLog, Long> {

    List<GpsLog> findByTripIdOrderByRecordedAtAsc(UUID tripId);

    Page<GpsLog> findByBusIdOrderByRecordedAtDesc(UUID busId, Pageable pageable);

    Page<GpsLog> findByDriverIdOrderByRecordedAtDesc(UUID driverId, Pageable pageable);
}
