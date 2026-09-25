package com.smarttransit.stop.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.route.dto.RouteResponse;
import com.smarttransit.route.service.RouteService;
import com.smarttransit.stop.dto.StopResponse;
import com.smarttransit.stop.service.StopService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/stops")
@Tag(name = "Public Stops", description = "Endpoints for passengers to explore bus stops and nearby stations")
public class StopController {

    private final StopService stopService;
    private final RouteService routeService;
    private final com.smarttransit.config.CleanFiveDatasetInitializer cleanInitializer;

    public StopController(StopService stopService, RouteService routeService, com.smarttransit.config.CleanFiveDatasetInitializer cleanInitializer) {
        this.stopService = stopService;
        this.routeService = routeService;
        this.cleanInitializer = cleanInitializer;
    }

    @GetMapping("/active")
    @Operation(summary = "Get active stops", description = "Returns all currently active bus stops in the system")
    public ApiResponse<List<StopResponse>> getActiveStops() {
        List<StopResponse> response = stopService.getActiveStops();
        return ApiResponse.success("Active stops retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get stop by ID", description = "Retrieves information for a specific bus stop")
    public ApiResponse<StopResponse> getStopById(@PathVariable UUID id) {
        StopResponse response = stopService.getStopById(id);
        return ApiResponse.success("Stop retrieved", response);
    }

    @GetMapping("/nearby")
    @Operation(summary = "Get nearby stops", description = "Finds bus stops within a given radius (km) of latitude and longitude")
    public ApiResponse<List<StopResponse>> getNearbyStops(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "5.0") double radiusKm) {
        List<StopResponse> response = stopService.getNearbyStops(lat, lon, radiusKm);
        return ApiResponse.success("Nearby stops retrieved", response);
    }

    @GetMapping("/{id}/routes")
    @Operation(summary = "Get routes passing through stop", description = "Lists all active transit routes that stop at this location")
    public ApiResponse<List<RouteResponse>> getRoutesByStop(@PathVariable UUID id) {
        List<RouteResponse> response = routeService.getRoutesByStop(id);
        return ApiResponse.success("Routes passing through stop retrieved", response);
    }

    @PostMapping
    @Operation(summary = "Mark and create a new bus stop on the map", description = "Creates a new bus stop at the exact latitude and longitude clicked on the map")
    public ApiResponse<StopResponse> createStopFromMap(@jakarta.validation.Valid @RequestBody com.smarttransit.stop.dto.CreateStopRequest request) {
        StopResponse response = stopService.createStop(request);
        return ApiResponse.success("New bus stop marked and saved on map", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a bus stop", description = "Soft deletes a bus stop by ID")
    public ApiResponse<Void> deleteStopPublic(@PathVariable UUID id) {
        stopService.deleteStop(id);
        return ApiResponse.success("Bus stop deleted successfully", null);
    }

    @PostMapping("/reset-clean-5")
    public ApiResponse<String> resetCleanFive() {
        cleanInitializer.enforceFiveCleanRecordsWithHarsulTPoint();
        return ApiResponse.success("Enforced 5 clean records per category with Harsul T-Point", "OK");
    }
}
