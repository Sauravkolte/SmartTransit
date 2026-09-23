package com.smarttransit.trip.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.trip.dto.TripResponse;
import com.smarttransit.trip.service.TripService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/trips")
@Tag(name = "Public Trips", description = "Endpoints for passengers to explore live and upcoming trips along transit routes")
public class TripController {

    private final TripService tripService;

    public TripController(TripService tripService) {
        this.tripService = tripService;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get trip by ID", description = "Retrieves current trip run status and telemetry metadata")
    public ApiResponse<TripResponse> getTripById(@PathVariable UUID id) {
        TripResponse response = tripService.getTripById(id);
        return ApiResponse.success("Trip retrieved", response);
    }

    @GetMapping("/route/{routeId}/upcoming")
    @Operation(summary = "Get upcoming trips for route", description = "Lists upcoming and in-progress trips running on the specified route")
    public ApiResponse<List<TripResponse>> getUpcomingTripsForRoute(@PathVariable UUID routeId) {
        List<TripResponse> response = tripService.getUpcomingTripsForRoute(routeId);
        return ApiResponse.success("Upcoming trips retrieved", response);
    }
}
