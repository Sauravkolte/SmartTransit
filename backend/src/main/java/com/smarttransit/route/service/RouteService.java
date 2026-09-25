package com.smarttransit.route.service;

import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.Route;
import com.smarttransit.entity.RouteStatus;
import com.smarttransit.entity.RouteStop;
import com.smarttransit.entity.Stop;
import com.smarttransit.exception.BadRequestException;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.RouteRepository;
import com.smarttransit.repository.RouteStopRepository;
import com.smarttransit.repository.StopRepository;
import com.smarttransit.route.dto.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class RouteService {

    private final RouteRepository routeRepository;
    private final StopRepository stopRepository;
    private final RouteStopRepository routeStopRepository;

    public RouteService(RouteRepository routeRepository,
                        StopRepository stopRepository,
                        RouteStopRepository routeStopRepository) {
        this.routeRepository = routeRepository;
        this.stopRepository = stopRepository;
        this.routeStopRepository = routeStopRepository;
    }

    @Transactional(readOnly = true)
    public PagedResponse<RouteResponse> getAllRoutes(Pageable pageable) {
        Page<Route> page = routeRepository.findByDeletedFalse(pageable);
        return PagedResponse.of(page.map(RouteResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public List<RouteResponse> getActiveRoutes() {
        return routeRepository.findByStatusAndDeletedFalse(RouteStatus.ACTIVE).stream()
                .filter(r -> r.getRouteNumber() != null
                        && !r.getRouteNumber().startsWith("R-17")
                        && !r.getRouteNumber().startsWith("RT-17")
                        && !r.getRouteNumber().toUpperCase().contains("TEST")
                        && !r.getRouteNumber().equals("150")
                        && !r.getRouteNumber().equals("301"))
                .map(RouteResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PagedResponse<RouteResponse> getRoutesByStatus(RouteStatus status, Pageable pageable) {
        Page<Route> page = routeRepository.findByStatusAndDeletedFalse(status, pageable);
        return PagedResponse.of(page.map(RouteResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<RouteResponse> searchRoutes(String query, Pageable pageable) {
        Page<Route> page = routeRepository.searchRoutes(query, pageable);
        return PagedResponse.of(page.map(RouteResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public RouteResponse getRouteById(UUID id) {
        Route route = findActiveRoute(id);
        return RouteResponse.fromEntity(route);
    }

    @Transactional(readOnly = true)
    public RouteDetailResponse getRouteDetails(UUID id) {
        Route route = findActiveRoute(id);
        return RouteDetailResponse.fromEntity(route);
    }

    @Transactional(readOnly = true)
    public List<RouteResponse> getRoutesByStop(UUID stopId) {
        return routeRepository.findRoutesPassingThroughStop(stopId, RouteStatus.ACTIVE).stream()
                .map(RouteResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public RouteDetailResponse createRoute(CreateRouteRequest request) {
        if (routeRepository.existsByRouteNumberAndDeletedFalse(request.getRouteNumber())) {
            throw new BadRequestException("Route number already exists: " + request.getRouteNumber());
        }

        Route route = new Route();
        route.setRouteNumber(request.getRouteNumber());
        route.setRouteName(request.getRouteName());
        route.setSource(request.getSource());
        route.setDestination(request.getDestination());
        route.setDescription(request.getDescription());
        route.setDistanceKm(request.getDistanceKm());
        route.setEstimatedDurationMinutes(request.getEstimatedDurationMinutes());
        route.setStatus(request.getStatus() != null ? request.getStatus() : RouteStatus.ACTIVE);
        if (request.getColorCode() != null && !request.getColorCode().isBlank()) {
            route.setColorCode(request.getColorCode());
        }

        if (request.getStops() != null && !request.getStops().isEmpty()) {
            request.getStops().sort(Comparator.comparingInt(RouteStopInputDto::getSequenceNumber));
            for (RouteStopInputDto stopDto : request.getStops()) {
                Stop stop = stopRepository.findByIdAndDeletedFalse(stopDto.getStopId())
                        .orElseThrow(() -> new ResourceNotFoundException("Stop", "id", stopDto.getStopId()));

                RouteStop routeStop = new RouteStop(
                        route,
                        stop,
                        stopDto.getSequenceNumber(),
                        stopDto.getDistanceFromStartKm(),
                        stopDto.getEstimatedTimeFromStartMin()
                );
                route.addRouteStop(routeStop);
            }
        }

        Route savedRoute = routeRepository.save(route);
        return RouteDetailResponse.fromEntity(savedRoute);
    }

    @Transactional
    public RouteResponse updateRoute(UUID id, UpdateRouteRequest request) {
        Route route = findActiveRoute(id);

        if (request.getRouteNumber() != null && !request.getRouteNumber().isBlank()
                && !request.getRouteNumber().equals(route.getRouteNumber())) {
            if (routeRepository.existsByRouteNumberAndDeletedFalse(request.getRouteNumber())) {
                throw new BadRequestException("Route number already exists: " + request.getRouteNumber());
            }
            route.setRouteNumber(request.getRouteNumber());
        }

        if (request.getRouteName() != null && !request.getRouteName().isBlank()) {
            route.setRouteName(request.getRouteName());
        }
        if (request.getSource() != null && !request.getSource().isBlank()) {
            route.setSource(request.getSource());
        }
        if (request.getDestination() != null && !request.getDestination().isBlank()) {
            route.setDestination(request.getDestination());
        }
        if (request.getDescription() != null) {
            route.setDescription(request.getDescription());
        }
        if (request.getDistanceKm() != null) {
            route.setDistanceKm(request.getDistanceKm());
        }
        if (request.getEstimatedDurationMinutes() != null) {
            route.setEstimatedDurationMinutes(request.getEstimatedDurationMinutes());
        }
        if (request.getStatus() != null) {
            route.setStatus(request.getStatus());
        }
        if (request.getColorCode() != null && !request.getColorCode().isBlank()) {
            route.setColorCode(request.getColorCode());
        }

        Route updatedRoute = routeRepository.save(route);
        return RouteResponse.fromEntity(updatedRoute);
    }

    @Transactional
    public RouteDetailResponse setRouteStops(UUID routeId, List<RouteStopInputDto> stopInputs) {
        Route route = findActiveRoute(routeId);

        route.getRouteStops().clear();
        routeRepository.saveAndFlush(route);

        if (stopInputs != null && !stopInputs.isEmpty()) {
            stopInputs.sort(Comparator.comparingInt(RouteStopInputDto::getSequenceNumber));
            for (RouteStopInputDto stopDto : stopInputs) {
                Stop stop = stopRepository.findByIdAndDeletedFalse(stopDto.getStopId())
                        .orElseThrow(() -> new ResourceNotFoundException("Stop", "id", stopDto.getStopId()));

                RouteStop routeStop = new RouteStop(
                        route,
                        stop,
                        stopDto.getSequenceNumber(),
                        stopDto.getDistanceFromStartKm(),
                        stopDto.getEstimatedTimeFromStartMin()
                );
                route.addRouteStop(routeStop);
            }
        }

        Route savedRoute = routeRepository.save(route);
        return RouteDetailResponse.fromEntity(savedRoute);
    }

    @Transactional
    public RouteResponse updateRouteStatus(UUID routeId, RouteStatus status) {
        Route route = findActiveRoute(routeId);
        route.setStatus(status);
        Route updatedRoute = routeRepository.save(route);
        return RouteResponse.fromEntity(updatedRoute);
    }

    @Transactional
    public void deleteRoute(UUID id) {
        Route route = findActiveRoute(id);
        route.setDeleted(true);
        route.setDeletedAt(LocalDateTime.now());
        route.setStatus(RouteStatus.INACTIVE);
        routeRepository.save(route);
    }

    private Route findActiveRoute(UUID id) {
        return routeRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Route", "id", id));
    }
}
