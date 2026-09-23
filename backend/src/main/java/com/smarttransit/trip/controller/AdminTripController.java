package com.smarttransit.trip.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.AssignmentStatus;
import com.smarttransit.entity.TripStatus;
import com.smarttransit.entity.User;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.security.UserPrincipal;
import com.smarttransit.trip.dto.*;
import com.smarttransit.trip.service.TripService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/trips")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Trip Management", description = "Endpoints for scheduling, dispatching, and managing transit trips and shift allocations")
public class AdminTripController {

    private final TripService tripService;
    private final UserRepository userRepository;

    public AdminTripController(TripService tripService, UserRepository userRepository) {
        this.tripService = tripService;
        this.userRepository = userRepository;
    }

    @GetMapping
    @Operation(summary = "Get paginated trips", description = "Returns a paginated list of trips with optional filters by status, route, bus, or driver")
    public ApiResponse<PagedResponse<TripResponse>> getTrips(
            @RequestParam(required = false) TripStatus status,
            @RequestParam(required = false) UUID routeId,
            @RequestParam(required = false) UUID busId,
            @RequestParam(required = false) UUID driverId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "scheduledStartTime") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        PagedResponse<TripResponse> response = tripService.getTrips(status, routeId, busId, driverId, pageable);
        return ApiResponse.success("Trips retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get trip by ID", description = "Retrieves trip execution details and linked bus, driver, and route metadata")
    public ApiResponse<TripResponse> getTripById(@PathVariable UUID id) {
        TripResponse response = tripService.getTripById(id);
        return ApiResponse.success("Trip retrieved", response);
    }

    @PostMapping
    @Operation(summary = "Schedule new trip", description = "Creates a scheduled trip with conflict validation on bus and driver")
    public ApiResponse<TripResponse> createTrip(@Valid @RequestBody CreateTripRequest request) {
        TripResponse response = tripService.createTrip(request);
        return ApiResponse.success("Trip scheduled successfully", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update scheduled trip", description = "Updates trip parameters before start")
    public ApiResponse<TripResponse> updateTrip(@PathVariable UUID id, @RequestBody UpdateTripRequest request) {
        TripResponse response = tripService.updateTrip(id, request);
        return ApiResponse.success("Trip updated successfully", response);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update trip status", description = "Transitions trip status and logs performance metrics")
    public ApiResponse<TripResponse> updateTripStatus(@PathVariable UUID id, @Valid @RequestBody TripStatusUpdateRequest request) {
        TripResponse response = tripService.updateTripStatus(id, request);
        return ApiResponse.success("Trip status updated", response);
    }

    @PostMapping("/{id}/cancel")
    @Operation(summary = "Cancel trip", description = "Cancels a scheduled or active trip with cancellation reason")
    public ApiResponse<TripResponse> cancelTrip(@PathVariable UUID id, @RequestBody Map<String, String> payload) {
        String reason = payload.get("reason");
        TripResponse response = tripService.cancelTrip(id, reason);
        return ApiResponse.success("Trip cancelled successfully", response);
    }

    // --- Shift and Vehicle Allocation endpoints ---

    @PostMapping("/assignments/driver")
    @Operation(summary = "Create driver shift assignment", description = "Allocates a driver to a bus and route roster")
    public ApiResponse<AssignmentResponse> createDriverAssignment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateDriverAssignmentRequest request) {
        User admin = userRepository.findById(principal.getId()).orElse(null);
        AssignmentResponse response = tripService.createDriverAssignment(request, admin);
        return ApiResponse.success("Driver assignment created", response);
    }

    @GetMapping("/assignments/driver")
    @Operation(summary = "Get driver shift assignments", description = "Returns active or historical driver assignments")
    public ApiResponse<PagedResponse<AssignmentResponse>> getDriverAssignments(
            @RequestParam(required = false) AssignmentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("startDate").descending());
        PagedResponse<AssignmentResponse> response = tripService.getDriverAssignments(status, pageable);
        return ApiResponse.success("Driver assignments retrieved", response);
    }

    @PostMapping("/assignments/bus")
    @Operation(summary = "Create bus route allocation", description = "Allocates a transit vehicle to a route")
    public ApiResponse<AssignmentResponse> createBusAssignment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateBusAssignmentRequest request) {
        User admin = userRepository.findById(principal.getId()).orElse(null);
        AssignmentResponse response = tripService.createBusAssignment(request, admin);
        return ApiResponse.success("Bus assignment created", response);
    }

    @GetMapping("/assignments/bus")
    @Operation(summary = "Get bus route allocations", description = "Returns active bus-to-route allocation records")
    public ApiResponse<PagedResponse<AssignmentResponse>> getBusAssignments(
            @RequestParam(required = false) AssignmentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("startDate").descending());
        PagedResponse<AssignmentResponse> response = tripService.getBusAssignments(status, pageable);
        return ApiResponse.success("Bus assignments retrieved", response);
    }
}
