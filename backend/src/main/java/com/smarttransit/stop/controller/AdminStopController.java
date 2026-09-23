package com.smarttransit.stop.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.StopStatus;
import com.smarttransit.stop.dto.CreateStopRequest;
import com.smarttransit.stop.dto.StopResponse;
import com.smarttransit.stop.dto.UpdateStopRequest;
import com.smarttransit.stop.service.StopService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/stops")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Stop Management", description = "Endpoints for creating and managing physical bus stops")
public class AdminStopController {

    private final StopService stopService;

    public AdminStopController(StopService stopService) {
        this.stopService = stopService;
    }

    @GetMapping
    @Operation(summary = "Get paginated stops", description = "Returns paginated list of bus stops with optional search and status filters")
    public ApiResponse<PagedResponse<StopResponse>> getStops(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) StopStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PagedResponse<StopResponse> response;
        if (search != null && !search.isBlank()) {
            response = stopService.searchStops(search, pageable);
        } else if (status != null) {
            response = stopService.getStopsByStatus(status, pageable);
        } else {
            response = stopService.getAllStops(pageable);
        }

        return ApiResponse.success("Stops retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get stop by ID", description = "Retrieves information for a specific bus stop")
    public ApiResponse<StopResponse> getStopById(@PathVariable UUID id) {
        StopResponse response = stopService.getStopById(id);
        return ApiResponse.success("Stop retrieved", response);
    }

    @PostMapping
    @Operation(summary = "Create bus stop", description = "Registers a new bus stop with GPS coordinates and landmark details")
    public ApiResponse<StopResponse> createStop(@Valid @RequestBody CreateStopRequest request) {
        StopResponse response = stopService.createStop(request);
        return ApiResponse.success("Stop created successfully", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update bus stop", description = "Updates coordinates, address, or operating status of a bus stop")
    public ApiResponse<StopResponse> updateStop(@PathVariable UUID id, @RequestBody UpdateStopRequest request) {
        StopResponse response = stopService.updateStop(id, request);
        return ApiResponse.success("Stop updated successfully", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Soft delete stop", description = "Soft deletes a bus stop from the network")
    public ApiResponse<Void> deleteStop(@PathVariable UUID id) {
        stopService.deleteStop(id);
        return ApiResponse.success("Stop deleted successfully", null);
    }
}
