package com.smarttransit.tracking.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.tracking.dto.BusLocationHistoryResponse;
import com.smarttransit.tracking.dto.LiveBusLocationDto;
import com.smarttransit.tracking.service.TelemetryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tracking")
@Tag(name = "Public Real-Time Tracking", description = "Public endpoints for passengers to track live bus positions, route fleets, and breadcrumb histories")
public class TrackingController {

    private final TelemetryService telemetryService;

    public TrackingController(TelemetryService telemetryService) {
        this.telemetryService = telemetryService;
    }

    @GetMapping("/bus/{busId}")
    @Operation(summary = "Get live bus location", description = "Retrieves sub-millisecond cached location from Redis with DB fallback")
    public ApiResponse<LiveBusLocationDto> getBusLocation(@PathVariable UUID busId) {
        LiveBusLocationDto response = telemetryService.getLiveBusLocation(busId);
        return ApiResponse.success("Live bus location retrieved", response);
    }

    @GetMapping("/fleet")
    @Operation(summary = "Get global active fleet tracking", description = "Retrieves live location data for all active buses currently in operation")
    public ApiResponse<List<LiveBusLocationDto>> getLiveFleet() {
        List<LiveBusLocationDto> response = telemetryService.getLiveFleet();
        return ApiResponse.success("Global fleet live telemetry retrieved", response);
    }

    @GetMapping("/route/{routeId}")
    @Operation(summary = "Get live buses on route", description = "Retrieves live coordinates of all active buses currently operating trips on this route")
    public ApiResponse<List<LiveBusLocationDto>> getRouteBuses(@PathVariable UUID routeId) {
        List<LiveBusLocationDto> response = telemetryService.getLiveRouteBuses(routeId);
        return ApiResponse.success("Live route buses retrieved", response);
    }

    @GetMapping("/trip/{tripId}")
    @Operation(summary = "Get live trip tracking", description = "Retrieves live location of the bus assigned to this trip")
    public ApiResponse<LiveBusLocationDto> getTripLocation(@PathVariable UUID tripId) {
        LiveBusLocationDto response = telemetryService.getLiveTripLocation(tripId);
        return ApiResponse.success("Live trip tracking retrieved", response);
    }

    @GetMapping("/bus/{busId}/history")
    @Operation(summary = "Get bus location history", description = "Retrieves recent breadcrumb points for trajectory polyline visualization")
    public ApiResponse<List<BusLocationHistoryResponse>> getBusHistory(
            @PathVariable UUID busId,
            @RequestParam(defaultValue = "50") int limit) {
        List<BusLocationHistoryResponse> response = telemetryService.getBusHistory(busId, limit);
        return ApiResponse.success("Bus location history retrieved", response);
    }

    @GetMapping("/trip/{tripId}/trajectory")
    @Operation(summary = "Get trip trajectory", description = "Retrieves full historical trajectory of recorded GPS points for this trip")
    public ApiResponse<List<BusLocationHistoryResponse>> getTripTrajectory(@PathVariable UUID tripId) {
        List<BusLocationHistoryResponse> response = telemetryService.getTripTrajectory(tripId);
        return ApiResponse.success("Trip trajectory retrieved", response);
    }
}
