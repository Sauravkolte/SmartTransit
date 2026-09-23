package com.smarttransit.repository;

import com.smarttransit.entity.Trip;
import com.smarttransit.entity.TripStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TripRepository extends JpaRepository<Trip, UUID> {

    Page<Trip> findByStatus(TripStatus status, Pageable pageable);

    Page<Trip> findByRouteId(UUID routeId, Pageable pageable);

    Page<Trip> findByDriverId(UUID driverId, Pageable pageable);

    Page<Trip> findByBusId(UUID busId, Pageable pageable);

    List<Trip> findByDriverIdAndStatusIn(UUID driverId, Collection<TripStatus> statuses);

    List<Trip> findByBusIdAndStatusIn(UUID busId, Collection<TripStatus> statuses);

    List<Trip> findByRouteIdAndStatus(UUID routeId, TripStatus status);

    Optional<Trip> findFirstByDriverIdAndStatus(UUID driverId, TripStatus status);

    Optional<Trip> findFirstByBusIdAndStatus(UUID busId, TripStatus status);

    boolean existsByDriverIdAndStatusIn(UUID driverId, Collection<TripStatus> statuses);

    boolean existsByBusIdAndStatusIn(UUID busId, Collection<TripStatus> statuses);

    Page<Trip> findByScheduledStartTimeBetween(LocalDateTime start, LocalDateTime end, Pageable pageable);

    @Query("SELECT t FROM Trip t WHERE " +
            "(:status IS NULL OR t.status = :status) AND " +
            "(:routeId IS NULL OR t.route.id = :routeId) AND " +
            "(:busId IS NULL OR t.bus.id = :busId) AND " +
            "(:driverId IS NULL OR t.driver.id = :driverId)")
    Page<Trip> filterTrips(@Param("status") TripStatus status,
                           @Param("routeId") UUID routeId,
                           @Param("busId") UUID busId,
                           @Param("driverId") UUID driverId,
                           Pageable pageable);

    @Query("SELECT t FROM Trip t WHERE t.route.id = :routeId AND t.status IN ('SCHEDULED', 'IN_PROGRESS') " +
            "ORDER BY t.scheduledStartTime ASC")
    List<Trip> findUpcomingTripsForRoute(@Param("routeId") UUID routeId);

    long countByStatus(TripStatus status);

    long countByScheduledStartTimeBetween(LocalDateTime start, LocalDateTime end);

    long countByStatusAndScheduledStartTimeBetween(TripStatus status, LocalDateTime start, LocalDateTime end);

    List<Trip> findByScheduledStartTimeBetween(LocalDateTime start, LocalDateTime end);
}
