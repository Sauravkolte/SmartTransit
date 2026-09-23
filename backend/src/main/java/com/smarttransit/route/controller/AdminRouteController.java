package com.smarttransit.route.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.RouteStatus;
import com.smarttransit.route.dto.*;
import com.smarttransit.route.service.RouteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/routes")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Route Management", description = "Endpoints for creating and administering transit routes and itineraries")
public class AdminRouteController {

    private final RouteService routeService;

    public AdminRouteController(RouteService routeService) {
        this.routeService = routeService;
    }

    @GetMapping
    @Operation(summary = "Get paginated routes", description = "Returns a paginated list of routes with optional search and status filters")
    public ApiResponse<PagedResponse<RouteResponse>> getRoutes(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) RouteStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PagedResponse<RouteResponse> response;
        if (search != null && !search.isBlank()) {
            response = routeService.searchRoutes(search, pageable);
        } else if (status != null) {
            response = routeService.getRoutesByStatus(status, pageable);
        } else {
            response = routeService.getAllRoutes(pageable);
        }

        return ApiResponse.success("Routes retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get route details", description = "Retrieves complete route information along with ordered stop sequence")
    public ApiResponse<RouteDetailResponse> getRouteDetails(@PathVariable UUID id) {
        RouteDetailResponse response = routeService.getRouteDetails(id);
        return ApiResponse.success("Route details retrieved", response);
    }

    @PostMapping
    @Operation(summary = "Create route", description = "Creates a new route with source, destination, and optional stop sequence")
    public ApiResponse<RouteDetailResponse> createRoute(@Valid @RequestBody CreateRouteRequest request) {
        RouteDetailResponse response = routeService.createRoute(request);
        return ApiResponse.success("Route created successfully", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update route details", description = "Updates route metadata, endpoints, or duration")
    public ApiResponse<RouteResponse> updateRoute(@PathVariable UUID id, @RequestBody UpdateRouteRequest request) {
        RouteResponse response = routeService.updateRoute(id, request);
        return ApiResponse.success("Route updated successfully", response);
    }

    @PutMapping("/{id}/stops")
    @Operation(summary = "Set route stops sequence", description = "Replaces and re-sequences stops assigned to a route")
    public ApiResponse<RouteDetailResponse> setRouteStops(@PathVariable UUID id, @Valid @RequestBody List<RouteStopInputDto> stops) {
        RouteDetailResponse response = routeService.setRouteStops(id, stops);
        return ApiResponse.success("Route stops updated successfully", response);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update route status", description = "Toggles route status between ACTIVE, INACTIVE, and SUSPENDED")
    public ApiResponse<RouteResponse> updateRouteStatus(@PathVariable UUID id, @RequestBody Map<String, String> payload) {
        String statusStr = payload.get("status");
        RouteStatus status = RouteStatus.valueOf(statusStr.toUpperCase());
        RouteResponse response = routeService.updateRouteStatus(id, status);
        return ApiResponse.success("Route status updated", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Soft delete route", description = "Deactivates and marks a route as deleted")
    public ApiResponse<Void> deleteRoute(@PathVariable UUID id) {
        routeService.deleteRoute(id);
        return ApiResponse.success("Route deleted successfully", null);
    }
}
