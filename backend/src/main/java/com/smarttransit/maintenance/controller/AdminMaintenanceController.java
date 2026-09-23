package com.smarttransit.maintenance.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.entity.MaintenanceStatus;
import com.smarttransit.maintenance.dto.CreateMaintenanceRequest;
import com.smarttransit.maintenance.dto.MaintenanceRecordResponse;
import com.smarttransit.maintenance.dto.UpdateMaintenanceRequest;
import com.smarttransit.maintenance.service.MaintenanceService;
import com.smarttransit.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/maintenance")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Fleet Maintenance", description = "Endpoints for managing bus servicing, repairs, inspections, and overhauls")
public class AdminMaintenanceController {

    private final MaintenanceService maintenanceService;

    public AdminMaintenanceController(MaintenanceService maintenanceService) {
        this.maintenanceService = maintenanceService;
    }

    @PostMapping
    @Operation(summary = "Schedule maintenance record", description = "Schedules maintenance, repair, or inspection for a bus")
    public ApiResponse<MaintenanceRecordResponse> scheduleMaintenance(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateMaintenanceRequest request) {
        MaintenanceRecordResponse response = maintenanceService.scheduleMaintenance(principal.getId(), request);
        return ApiResponse.success("Maintenance scheduled successfully", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update maintenance record", description = "Updates maintenance status, actual cost, odometer, and completed date")
    public ApiResponse<MaintenanceRecordResponse> updateMaintenance(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateMaintenanceRequest request) {
        MaintenanceRecordResponse response = maintenanceService.updateMaintenance(id, request);
        return ApiResponse.success("Maintenance record updated successfully", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get maintenance record details", description = "Retrieves a single maintenance record by ID")
    public ApiResponse<MaintenanceRecordResponse> getMaintenanceRecord(@PathVariable UUID id) {
        MaintenanceRecordResponse response = maintenanceService.getMaintenanceRecord(id);
        return ApiResponse.success("Maintenance record retrieved", response);
    }

    @GetMapping
    @Operation(summary = "List maintenance records", description = "Retrieves maintenance records with optional status or bus filters")
    public ApiResponse<Page<MaintenanceRecordResponse>> getAllRecords(
            @PageableDefault(size = 20) Pageable pageable,
            @RequestParam(required = false) MaintenanceStatus status,
            @RequestParam(required = false) UUID busId) {
        Page<MaintenanceRecordResponse> response = maintenanceService.getAllRecords(pageable, status, busId);
        return ApiResponse.success("Maintenance records retrieved", response);
    }

    @GetMapping("/bus/{busId}")
    @Operation(summary = "Get bus maintenance history", description = "Retrieves complete maintenance and servicing log for a specific bus")
    public ApiResponse<Page<MaintenanceRecordResponse>> getBusMaintenanceHistory(
            @PathVariable UUID busId,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<MaintenanceRecordResponse> response = maintenanceService.getBusMaintenanceHistory(busId, pageable);
        return ApiResponse.success("Bus maintenance history retrieved", response);
    }
}
