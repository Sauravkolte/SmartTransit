package com.smarttransit.trip.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.entity.TripStatus;
import com.smarttransit.security.UserPrincipal;
import com.smarttransit.trip.dto.DriverTripActionRequest;
import com.smarttransit.trip.dto.TripResponse;
import com.smarttransit.trip.service.TripService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/driver/trips")
@PreAuthorize("hasRole('DRIVER')")
@Tag(name = "Driver Mobile Trips", description = "Endpoints for driver mobile application to view assigned trips, start, pause, and complete journeys")
public class DriverTripController {

    private final TripService tripService;

    public DriverTripController(TripService tripService) {
        this.tripService = tripService;
    }

    @GetMapping
    @Operation(summary = "Get driver assigned trips", description = "Retrieves upcoming and active trips assigned to the authenticated driver")
    public ApiResponse<List<TripResponse>> getMyTrips(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) List<TripStatus> status) {
        List<TripResponse> response = tripService.getDriverTrips(principal.getId(), status);
        return ApiResponse.success("Driver trips retrieved", response);
    }

    @PostMapping("/{id}/start")
    @Operation(summary = "Start trip", description = "Driver marks trip as IN_PROGRESS and records initial departure coordinates")
    public ApiResponse<TripResponse> startTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody(required = false) DriverTripActionRequest request) {
        DriverTripActionRequest req = request != null ? request : new DriverTripActionRequest();
        TripResponse response = tripService.driverStartTrip(principal.getId(), id, req);
        return ApiResponse.success("Trip started successfully", response);
    }

    @PostMapping("/{id}/pause")
    @Operation(summary = "Pause trip", description = "Driver temporarily pauses trip due to traffic, rest stop, or delay")
    public ApiResponse<TripResponse> pauseTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody(required = false) DriverTripActionRequest request) {
        DriverTripActionRequest req = request != null ? request : new DriverTripActionRequest();
        TripResponse response = tripService.driverPauseTrip(principal.getId(), id, req);
        return ApiResponse.success("Trip paused", response);
    }

    @PostMapping("/{id}/resume")
    @Operation(summary = "Resume trip", description = "Driver resumes journey after pause")
    public ApiResponse<TripResponse> resumeTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody(required = false) DriverTripActionRequest request) {
        DriverTripActionRequest req = request != null ? request : new DriverTripActionRequest();
        TripResponse response = tripService.driverResumeTrip(principal.getId(), id, req);
        return ApiResponse.success("Trip resumed successfully", response);
    }

    @PostMapping("/{id}/complete")
    @Operation(summary = "Complete trip", description = "Driver reaches destination, records final odometer/duration and completes trip")
    public ApiResponse<TripResponse> completeTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody(required = false) DriverTripActionRequest request) {
        DriverTripActionRequest req = request != null ? request : new DriverTripActionRequest();
        TripResponse response = tripService.driverCompleteTrip(principal.getId(), id, req);
        return ApiResponse.success("Trip completed successfully", response);
    }
}
