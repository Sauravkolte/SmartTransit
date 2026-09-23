package com.smarttransit.bus.controller;

import com.smarttransit.bus.dto.BusLocationUpdateDto;
import com.smarttransit.bus.dto.BusResponse;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.bus.dto.UpdateBusRequest;
import com.smarttransit.bus.service.BusService;
import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/buses")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Bus Management", description = "Endpoints for managing bus fleet, specifications, and statuses")
public class AdminBusController {

    private final BusService busService;

    public AdminBusController(BusService busService) {
        this.busService = busService;
    }

    @GetMapping
    @Operation(summary = "Get paginated buses", description = "Returns a paginated list of buses with optional search, status, and busType filters")
    public ApiResponse<PagedResponse<BusResponse>> getBuses(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) BusStatus status,
            @RequestParam(required = false) BusType busType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PagedResponse<BusResponse> response;
        if (search != null && !search.isBlank()) {
            response = busService.searchBuses(search, pageable);
        } else if (status != null) {
            response = busService.getBusesByStatus(status, pageable);
        } else if (busType != null) {
            response = busService.getBusesByType(busType, pageable);
        } else {
            response = busService.getAllBuses(pageable);
        }

        return ApiResponse.success("Buses retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get bus by ID", description = "Retrieves complete vehicle information for a specific bus")
    public ApiResponse<BusResponse> getBusById(@PathVariable UUID id) {
        BusResponse response = busService.getBusById(id);
        return ApiResponse.success("Bus retrieved", response);
    }

    @PostMapping
    @Operation(summary = "Add bus to fleet", description = "Provisions a new bus record in the fleet")
    public ApiResponse<BusResponse> createBus(@Valid @RequestBody CreateBusRequest request) {
        BusResponse response = busService.createBus(request);
        return ApiResponse.success("Bus created successfully", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update bus", description = "Updates bus specifications, capacity, or details")
    public ApiResponse<BusResponse> updateBus(@PathVariable UUID id, @RequestBody UpdateBusRequest request) {
        BusResponse response = busService.updateBus(id, request);
        return ApiResponse.success("Bus updated successfully", response);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update bus status", description = "Changes operating status (ACTIVE, INACTIVE, MAINTENANCE, BREAKDOWN, OFFLINE)")
    public ApiResponse<BusResponse> updateBusStatus(@PathVariable UUID id, @RequestBody Map<String, String> payload) {
        String statusStr = payload.get("status");
        BusStatus status = BusStatus.valueOf(statusStr.toUpperCase());
        BusResponse response = busService.updateBusStatus(id, status);
        return ApiResponse.success("Bus status updated", response);
    }

    @PatchMapping("/{id}/location")
    @Operation(summary = "Update bus GPS location", description = "Updates live GPS coordinates, speed, and heading")
    public ApiResponse<BusResponse> updateBusLocation(@PathVariable UUID id, @Valid @RequestBody BusLocationUpdateDto locationDto) {
        BusResponse response = busService.updateBusLocation(id, locationDto);
        return ApiResponse.success("Bus location updated", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Soft delete bus", description = "Removes bus from fleet and marks as deleted")
    public ApiResponse<Void> deleteBus(@PathVariable UUID id) {
        busService.deleteBus(id);
        return ApiResponse.success("Bus deleted successfully", null);
    }
}
