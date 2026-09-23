package com.smarttransit.repository;

import com.smarttransit.entity.Stop;
import com.smarttransit.entity.StopStatus;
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
public interface StopRepository extends JpaRepository<Stop, UUID> {

    Optional<Stop> findByIdAndDeletedFalse(UUID id);

    Optional<Stop> findByStopCodeAndDeletedFalse(String stopCode);

    boolean existsByStopCodeAndDeletedFalse(String stopCode);

    Page<Stop> findByDeletedFalse(Pageable pageable);

    Page<Stop> findByStatusAndDeletedFalse(StopStatus status, Pageable pageable);

    List<Stop> findByStatusAndDeletedFalse(StopStatus status);

    @Query("SELECT s FROM Stop s WHERE s.deleted = false AND " +
            "(LOWER(s.stopName) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(s.stopCode) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(s.landmark) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(s.address) LIKE LOWER(CONCAT('%', :query, '%')))")
    Page<Stop> searchStops(@Param("query") String query, Pageable pageable);

    @Query(value = "SELECT * FROM stops s WHERE s.deleted = false AND s.status = 'ACTIVE' AND " +
            "(6371 * acos(least(1.0, greatest(-1.0, cos(radians(:lat)) * cos(radians(s.latitude)) * " +
            "cos(radians(s.longitude) - radians(:lon)) + " +
            "sin(radians(:lat)) * sin(radians(s.latitude)))))) <= :radiusKm " +
            "ORDER BY (6371 * acos(least(1.0, greatest(-1.0, cos(radians(:lat)) * cos(radians(s.latitude)) * " +
            "cos(radians(s.longitude) - radians(:lon)) + " +
            "sin(radians(:lat)) * sin(radians(s.latitude)))))) ASC",
            nativeQuery = true)
    List<Stop> findNearbyStops(@Param("lat") double lat, @Param("lon") double lon, @Param("radiusKm") double radiusKm);

    long countByDeletedFalse();

    long countByStatusAndDeletedFalse(StopStatus status);
}
