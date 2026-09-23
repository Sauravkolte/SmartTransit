package com.smarttransit.notification.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.notification.dto.RegisterDeviceTokenRequest;
import com.smarttransit.notification.service.PushNotificationService;
import com.smarttransit.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/driver/device-token")
@PreAuthorize("hasAnyRole('DRIVER', 'ADMIN')")
@Tag(name = "Driver Device Tokens", description = "Endpoints for drivers to register and update FCM mobile device push tokens")
public class DriverDeviceTokenController {

    private final PushNotificationService pushNotificationService;

    public DriverDeviceTokenController(PushNotificationService pushNotificationService) {
        this.pushNotificationService = pushNotificationService;
    }

    @PostMapping
    @Operation(summary = "Register or refresh mobile FCM device token for authenticated driver")
    public ApiResponse<Void> registerToken(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody RegisterDeviceTokenRequest request) {
        pushNotificationService.registerDriverDeviceToken(principal.getId(), request.getToken());
        return ApiResponse.success("Driver device token registered successfully", null);
    }
}
