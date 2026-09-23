package com.smarttransit.system.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.security.UserPrincipal;
import com.smarttransit.system.dto.CreateSettingRequest;
import com.smarttransit.system.dto.SystemSettingResponse;
import com.smarttransit.system.dto.UpdateSettingRequest;
import com.smarttransit.system.service.SystemSettingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/settings")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin System Settings", description = "Endpoints for viewing and updating system configuration parameters")
public class AdminSystemSettingController {

    private final SystemSettingService systemSettingService;

    public AdminSystemSettingController(SystemSettingService systemSettingService) {
        this.systemSettingService = systemSettingService;
    }

    @GetMapping
    @Operation(summary = "List all system settings", description = "Retrieves all platform settings and configuration flags")
    public ApiResponse<List<SystemSettingResponse>> getAllSettings() {
        List<SystemSettingResponse> settings = systemSettingService.getAllSettings();
        return ApiResponse.success("System settings retrieved successfully", settings);
    }

    @GetMapping("/{key}")
    @Operation(summary = "Get system setting by key", description = "Retrieves a single system setting by its unique key")
    public ApiResponse<SystemSettingResponse> getSettingByKey(@PathVariable String key) {
        SystemSettingResponse setting = systemSettingService.getSettingByKey(key);
        return ApiResponse.success("System setting retrieved successfully", setting);
    }

    @PutMapping("/{key}")
    @Operation(summary = "Update system setting", description = "Updates the value of a system setting with type validation and audit logging")
    public ApiResponse<SystemSettingResponse> updateSetting(
            @PathVariable String key,
            @Valid @RequestBody UpdateSettingRequest request,
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest httpRequest) {
        UUID adminUserId = principal != null ? principal.getId() : null;
        SystemSettingResponse updated = systemSettingService.updateSetting(key, request, adminUserId, httpRequest);
        return ApiResponse.success("System setting updated successfully", updated);
    }

    @PostMapping
    @Operation(summary = "Create custom system setting", description = "Registers a new configuration key with data type validation")
    public ApiResponse<SystemSettingResponse> createSetting(
            @Valid @RequestBody CreateSettingRequest request,
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest httpRequest) {
        UUID adminUserId = principal != null ? principal.getId() : null;
        SystemSettingResponse created = systemSettingService.createSetting(request, adminUserId, httpRequest);
        return ApiResponse.success("System setting created successfully", created);
    }
}
