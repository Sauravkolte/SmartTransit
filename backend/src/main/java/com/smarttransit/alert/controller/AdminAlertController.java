package com.smarttransit.alert.controller;

import com.smarttransit.alert.dto.EmergencyAlertResponse;
import com.smarttransit.alert.dto.ResolveAlertRequest;
import com.smarttransit.alert.service.AlertService;
import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.entity.AlertSeverity;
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

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/alerts")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Incident & Emergency Dispatch", description = "Endpoints for dispatchers and administrators to monitor, triage, and resolve emergency alerts")
public class AdminAlertController {

    private final AlertService alertService;

    public AdminAlertController(AlertService alertService) {
        this.alertService = alertService;
    }

    @GetMapping("/active")
    @Operation(summary = "Get active unresolved alerts feed", description = "High-priority feed of all currently open emergency incidents requiring dispatcher attention")
    public ApiResponse<Page<EmergencyAlertResponse>> getActiveAlerts(@PageableDefault(size = 20) Pageable pageable) {
        Page<EmergencyAlertResponse> response = alertService.getActiveAlerts(pageable);
        return ApiResponse.success("Active emergency alerts retrieved", response);
    }

    @GetMapping
    @Operation(summary = "List all emergency alerts", description = "Filtered list of emergency alerts by severity, bus, or resolved status")
    public ApiResponse<Page<EmergencyAlertResponse>> getAllAlerts(
            @PageableDefault(size = 20) Pageable pageable,
            @RequestParam(required = false) Boolean resolved,
            @RequestParam(required = false) AlertSeverity severity,
            @RequestParam(required = false) UUID busId) {
        Page<EmergencyAlertResponse> response = alertService.getAllAlerts(pageable, resolved, severity, busId);
        return ApiResponse.success("Emergency alerts retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get alert details", description = "Retrieves full details of an emergency alert by ID")
    public ApiResponse<EmergencyAlertResponse> getAlertById(@PathVariable UUID id) {
        EmergencyAlertResponse response = alertService.getAlertById(id);
        return ApiResponse.success("Emergency alert retrieved", response);
    }

    @RequestMapping(value = "/{id}/resolve", method = {RequestMethod.POST, RequestMethod.PUT})
    @Operation(summary = "Resolve emergency alert", description = "Dispatcher marks an emergency incident as resolved with operational notes")
    public ApiResponse<EmergencyAlertResponse> resolveAlert(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody ResolveAlertRequest request) {
        EmergencyAlertResponse response = alertService.resolveAlert(principal.getId(), id, request);
        return ApiResponse.success("Emergency alert resolved successfully", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Dismiss or delete emergency alert", description = "Deletes an emergency alert from the dispatch console")
    public ApiResponse<Void> deleteAlert(@PathVariable UUID id) {
        alertService.deleteAlert(id);
        return ApiResponse.success("Emergency alert dismissed successfully", null);
    }

    @GetMapping("/count/unresolved")
    @Operation(summary = "Count unresolved alerts", description = "Retrieves current active badge count for dispatcher UI headers")
    public ApiResponse<Map<String, Long>> countUnresolved() {
        long count = alertService.countUnresolvedAlerts();
        return ApiResponse.success("Unresolved count retrieved", Map.of("unresolvedAlerts", count));
    }
}
