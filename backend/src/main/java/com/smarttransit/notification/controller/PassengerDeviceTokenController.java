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
@RequestMapping("/api/v1/passenger/device-token")
@PreAuthorize("hasAnyRole('PASSENGER', 'ADMIN')")
@Tag(name = "Passenger Device Tokens", description = "Endpoints for passengers to register and update FCM mobile device push tokens")
public class PassengerDeviceTokenController {

    private final PushNotificationService pushNotificationService;

    public PassengerDeviceTokenController(PushNotificationService pushNotificationService) {
        this.pushNotificationService = pushNotificationService;
    }

    @PostMapping
    @Operation(summary = "Register or refresh mobile FCM device token for authenticated passenger")
    public ApiResponse<Void> registerToken(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody RegisterDeviceTokenRequest request) {
        pushNotificationService.registerPassengerDeviceToken(principal.getId(), request.getToken());
        return ApiResponse.success("Passenger device token registered successfully", null);
    }
}
