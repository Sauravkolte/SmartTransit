package com.smarttransit.repository;

import com.smarttransit.entity.Route;
import com.smarttransit.entity.RouteStatus;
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
public interface RouteRepository extends JpaRepository<Route, UUID> {

    Optional<Route> findByIdAndDeletedFalse(UUID id);

    Optional<Route> findByRouteNumberAndDeletedFalse(String routeNumber);

    boolean existsByRouteNumberAndDeletedFalse(String routeNumber);

    Page<Route> findByDeletedFalse(Pageable pageable);

    Page<Route> findByStatusAndDeletedFalse(RouteStatus status, Pageable pageable);

    List<Route> findByStatusAndDeletedFalse(RouteStatus status);

    @Query("SELECT r FROM Route r WHERE r.deleted = false AND " +
            "(LOWER(r.routeNumber) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(r.routeName) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(r.source) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(r.destination) LIKE LOWER(CONCAT('%', :query, '%')))")
    Page<Route> searchRoutes(@Param("query") String query, Pageable pageable);

    @Query("SELECT DISTINCT r FROM Route r JOIN r.routeStops rs WHERE rs.stop.id = :stopId AND r.deleted = false AND r.status = :status")
    List<Route> findRoutesPassingThroughStop(@Param("stopId") UUID stopId, @Param("status") RouteStatus status);

    long countByStatusAndDeletedFalse(RouteStatus status);

    long countByDeletedFalse();
}
