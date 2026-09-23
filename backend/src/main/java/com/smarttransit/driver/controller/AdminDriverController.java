package com.smarttransit.driver.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.driver.dto.CreateDriverRequest;
import com.smarttransit.driver.dto.DriverResponse;
import com.smarttransit.driver.dto.UpdateDriverRequest;
import com.smarttransit.driver.service.DriverService;
import com.smarttransit.entity.DriverStatus;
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
@RequestMapping("/api/v1/admin/drivers")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Driver Management", description = "Endpoints for administering drivers, onboarding, and fleet assignment")
public class AdminDriverController {

    private final DriverService driverService;

    public AdminDriverController(DriverService driverService) {
        this.driverService = driverService;
    }

    @GetMapping
    @Operation(summary = "Get paginated drivers", description = "Retrieves paginated list of drivers with optional search query and status filter")
    public ApiResponse<PagedResponse<DriverResponse>> getDrivers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) DriverStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PagedResponse<DriverResponse> response;
        if (search != null && !search.isBlank()) {
            response = driverService.searchDrivers(search, pageable);
        } else if (status != null) {
            response = driverService.getDriversByStatus(status, pageable);
        } else {
            response = driverService.getAllDrivers(pageable);
        }

        return ApiResponse.success("Drivers retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get driver by ID", description = "Retrieves detailed profile and assigned vehicle information for a driver")
    public ApiResponse<DriverResponse> getDriverById(@PathVariable UUID id) {
        DriverResponse response = driverService.getDriverById(id);
        return ApiResponse.success("Driver retrieved", response);
    }

    @PostMapping
    @Operation(summary = "Create driver", description = "Onboards a new driver, creates credentials, and links bus assignment")
    public ApiResponse<DriverResponse> createDriver(@Valid @RequestBody CreateDriverRequest request) {
        DriverResponse response = driverService.createDriver(request);
        return ApiResponse.success("Driver created successfully", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update driver", description = "Updates driver license, personal details, or notes")
    public ApiResponse<DriverResponse> updateDriver(@PathVariable UUID id, @RequestBody UpdateDriverRequest request) {
        DriverResponse response = driverService.updateDriver(id, request);
        return ApiResponse.success("Driver updated successfully", response);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update driver status", description = "Updates operational status (AVAILABLE, ON_TRIP, OFF_DUTY, SUSPENDED)")
    public ApiResponse<DriverResponse> updateDriverStatus(@PathVariable UUID id, @RequestBody Map<String, String> payload) {
        String statusStr = payload.get("status");
        DriverStatus status = DriverStatus.valueOf(statusStr.toUpperCase());
        DriverResponse response = driverService.updateDriverStatus(id, status);
        return ApiResponse.success("Driver status updated", response);
    }

    @PostMapping("/{id}/assign-bus")
    @Operation(summary = "Assign bus to driver", description = "Assigns or re-assigns a bus to a driver (send null busId to unassign)")
    public ApiResponse<DriverResponse> assignBus(@PathVariable UUID id, @RequestBody Map<String, String> payload) {
        String busIdStr = payload.get("busId");
        UUID busId = (busIdStr != null && !busIdStr.isBlank()) ? UUID.fromString(busIdStr) : null;
        DriverResponse response = driverService.assignBus(id, busId);
        return ApiResponse.success("Bus assigned to driver successfully", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Soft delete driver", description = "Soft deletes driver record and sets status to OFF_DUTY")
    public ApiResponse<Void> deleteDriver(@PathVariable UUID id) {
        driverService.deleteDriver(id);
        return ApiResponse.success("Driver deleted successfully", null);
    }
}
