package com.smarttransit.eta.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.eta.dto.StopEtaOverviewResponse;
import com.smarttransit.eta.dto.TripEtaResponse;
import com.smarttransit.eta.service.EtaCalculationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/eta")
@Tag(name = "ETA & Prediction Engine", description = "Public passenger endpoints for real-time stop arrival estimates, trip progress, and route timetables")
public class EtaController {

    private final EtaCalculationService etaCalculationService;

    public EtaController(EtaCalculationService etaCalculationService) {
        this.etaCalculationService = etaCalculationService;
    }

    @GetMapping("/stop/{stopId}")
    @Operation(summary = "Get stop arrivals and ETAs", description = "Retrieves upcoming bus arrivals, estimated arrival times, delays, and distances for passengers waiting at a specific stop")
    public ApiResponse<StopEtaOverviewResponse> getStopArrivals(@PathVariable UUID stopId) {
        StopEtaOverviewResponse response = etaCalculationService.getStopArrivals(stopId);
        return ApiResponse.success("Stop arrivals retrieved", response);
    }

    @GetMapping("/trip/{tripId}")
    @Operation(summary = "Get trip stop-by-stop ETAs", description = "Retrieves the sequential list of upcoming stops with distance, delay, and arrival countdown for an active trip")
    public ApiResponse<TripEtaResponse> getTripEta(@PathVariable UUID tripId) {
        TripEtaResponse response = etaCalculationService.getTripEta(tripId);
        return ApiResponse.success("Trip ETA retrieved", response);
    }

    @GetMapping("/bus/{busId}")
    @Operation(summary = "Get bus ETA", description = "Retrieves ETA and next stops for the active trip operated by this bus")
    public ApiResponse<TripEtaResponse> getBusEta(@PathVariable UUID busId) {
        TripEtaResponse response = etaCalculationService.getBusEta(busId);
        return ApiResponse.success("Bus ETA retrieved", response);
    }

    @GetMapping("/route/{routeId}")
    @Operation(summary = "Get route active buses ETA", description = "Retrieves live ETA overviews for all active buses currently running on a route")
    public ApiResponse<List<TripEtaResponse>> getRouteEtas(@PathVariable UUID routeId) {
        List<TripEtaResponse> response = etaCalculationService.getRouteEtas(routeId);
        return ApiResponse.success("Route ETAs retrieved", response);
    }
}
