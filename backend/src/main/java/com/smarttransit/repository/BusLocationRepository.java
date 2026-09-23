package com.smarttransit.repository;

import com.smarttransit.entity.BusLocation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BusLocationRepository extends JpaRepository<BusLocation, Long> {

    Optional<BusLocation> findTopByBusIdOrderByRecordedAtDesc(UUID busId);

    Optional<BusLocation> findTopByTripIdOrderByRecordedAtDesc(UUID tripId);

    List<BusLocation> findByBusIdOrderByRecordedAtDesc(UUID busId, Pageable pageable);

    List<BusLocation> findByTripIdOrderByRecordedAtAsc(UUID tripId);

    @Query("SELECT bl FROM BusLocation bl WHERE bl.busId IN :busIds AND bl.id IN (" +
           "  SELECT MAX(b2.id) FROM BusLocation b2 WHERE b2.busId IN :busIds GROUP BY b2.busId" +
           ")")
    List<BusLocation> findLatestLocationsForBuses(@Param("busIds") List<UUID> busIds);
}
