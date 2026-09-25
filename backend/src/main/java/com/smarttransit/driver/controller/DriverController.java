package com.smarttransit.driver.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.driver.dto.DriverResponse;
import com.smarttransit.driver.service.DriverService;
import com.smarttransit.entity.DriverStatus;
import com.smarttransit.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/driver")
@PreAuthorize("hasRole('DRIVER')")
@Tag(name = "Driver Mobile App", description = "Endpoints for driver mobile application to view profile, assigned vehicle, and manage duty status")
public class DriverController {

    private final DriverService driverService;

    public DriverController(DriverService driverService) {
        this.driverService = driverService;
    }

    @GetMapping("/profile")
    @Operation(summary = "Get driver profile", description = "Retrieves the authenticated driver's credentials, assigned bus, and status")
    public ApiResponse<DriverResponse> getProfile(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        DriverResponse response = driverService.getDriverByUserId(userPrincipal.getId());
        return ApiResponse.success("Driver profile retrieved", response);
    }

    @PostMapping("/select-bus")
    @Operation(summary = "Select bus for driver", description = "Driver confirms selection of a bus")
    public ApiResponse<DriverResponse> selectBus(@AuthenticationPrincipal UserPrincipal userPrincipal,
                                                @RequestBody Map<String, String> payload) {
        String busIdStr = payload.get("busId");
        UUID busId = (busIdStr != null && !busIdStr.isBlank()) ? UUID.fromString(busIdStr) : null;
        DriverResponse response = driverService.assignBusByUserId(userPrincipal.getId(), busId);
        return ApiResponse.success("Bus assigned successfully", response);
    }

    @PatchMapping("/status")
    @Operation(summary = "Update duty status", description = "Driver toggles duty status (e.g. AVAILABLE, ON_TRIP, OFF_DUTY)")
    public ApiResponse<DriverResponse> updateStatus(@AuthenticationPrincipal UserPrincipal userPrincipal,
                                                   @RequestBody Map<String, String> payload) {
        String statusStr = payload.get("status");
        DriverStatus status = DriverStatus.valueOf(statusStr.toUpperCase());
        DriverResponse response = driverService.updateDriverStatusByUserId(userPrincipal.getId(), status);
        return ApiResponse.success("Status updated successfully", response);
    }

    @PatchMapping("/fcm-token")
    @Operation(summary = "Update FCM token", description = "Updates driver device push notification registration token")
    public ApiResponse<DriverResponse> updateFcmToken(@AuthenticationPrincipal UserPrincipal userPrincipal,
                                                     @RequestBody Map<String, String> payload) {
        String fcmToken = payload.get("fcmToken");
        DriverResponse response = driverService.updateFcmTokenByUserId(userPrincipal.getId(), fcmToken);
        return ApiResponse.success("FCM token updated successfully", response);
    }
}
