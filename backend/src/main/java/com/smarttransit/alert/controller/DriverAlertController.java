package com.smarttransit.alert.controller;

import com.smarttransit.alert.dto.CreateEmergencyAlertRequest;
import com.smarttransit.alert.dto.EmergencyAlertResponse;
import com.smarttransit.alert.service.AlertService;
import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/driver/alerts")
@PreAuthorize("hasAnyRole('DRIVER', 'ADMIN')")
@Tag(name = "Driver Emergency Alerts", description = "Endpoints for driver mobile application to trigger emergency SOS alerts and view report history")
public class DriverAlertController {

    private final AlertService alertService;

    public DriverAlertController(AlertService alertService) {
        this.alertService = alertService;
    }

    @PostMapping("/emergency")
    @Operation(summary = "Trigger emergency SOS alert", description = "Driver mobile SOS panic button that triggers critical emergency dispatch across WebSocket channels")
    public ApiResponse<EmergencyAlertResponse> raiseAlert(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateEmergencyAlertRequest request) {
        EmergencyAlertResponse response = alertService.raiseAlert(principal.getId(), request);
        return ApiResponse.success("Emergency SOS alert broadcasted to dispatchers", response);
    }

    @GetMapping("/my-alerts")
    @Operation(summary = "Get driver alerts history", description = "Retrieves recent emergency and incident alerts reported by the authenticated driver")
    public ApiResponse<List<EmergencyAlertResponse>> getMyAlerts(@AuthenticationPrincipal UserPrincipal principal) {
        List<EmergencyAlertResponse> response = alertService.getDriverAlerts(principal.getId());
        return ApiResponse.success("Driver alerts retrieved", response);
    }
}
