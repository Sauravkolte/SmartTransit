package com.smarttransit.route.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.route.dto.RouteDetailResponse;
import com.smarttransit.route.dto.RouteResponse;
import com.smarttransit.route.service.RouteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/routes")
@Tag(name = "Public Routes", description = "Endpoints for passengers to explore bus routes and station itineraries")
public class RouteController {

    private final RouteService routeService;

    public RouteController(RouteService routeService) {
        this.routeService = routeService;
    }

    @GetMapping("/active")
    @Operation(summary = "Get active routes", description = "Returns list of all currently active transit routes")
    public ApiResponse<List<RouteResponse>> getActiveRoutes() {
        List<RouteResponse> response = routeService.getActiveRoutes();
        return ApiResponse.success("Active routes retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get route summary", description = "Retrieves high-level summary of a specific route")
    public ApiResponse<RouteResponse> getRouteById(@PathVariable UUID id) {
        RouteResponse response = routeService.getRouteById(id);
        return ApiResponse.success("Route retrieved", response);
    }

    @GetMapping("/{id}/details")
    @Operation(summary = "Get route details with stops", description = "Retrieves complete route path with all ordered stops and timings")
    public ApiResponse<RouteDetailResponse> getRouteDetails(@PathVariable UUID id) {
        RouteDetailResponse response = routeService.getRouteDetails(id);
        return ApiResponse.success("Route details retrieved", response);
    }

    @GetMapping("/search")
    @Operation(summary = "Search routes", description = "Searches routes by route number, name, source, or destination")
    public ApiResponse<PagedResponse<RouteResponse>> searchRoutes(
            @RequestParam String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("routeNumber").ascending());
        PagedResponse<RouteResponse> response = routeService.searchRoutes(query, pageable);
        return ApiResponse.success("Routes search results", response);
    }
}
