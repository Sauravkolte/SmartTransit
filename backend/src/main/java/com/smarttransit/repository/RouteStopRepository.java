package com.smarttransit.repository;

import com.smarttransit.entity.RouteStop;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RouteStopRepository extends JpaRepository<RouteStop, UUID> {

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"stop"})
    List<RouteStop> findByRouteIdOrderBySequenceNumberAsc(UUID routeId);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"route", "stop"})
    List<RouteStop> findByStopId(UUID stopId);

    void deleteByRouteId(UUID routeId);

    long countByRouteId(UUID routeId);
}
