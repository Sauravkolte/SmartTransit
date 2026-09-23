package com.smarttransit.user.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.security.UserPrincipal;
import com.smarttransit.user.dto.PassengerProfileResponse;
import com.smarttransit.user.dto.UpdatePassengerProfileRequest;
import com.smarttransit.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/passenger/profile")
@PreAuthorize("hasRole('PASSENGER')")
@Tag(name = "Passenger Profile", description = "Endpoints for passengers to view and update their profile and preferences")
public class PassengerProfileController {

    private final UserService userService;

    public PassengerProfileController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @Operation(summary = "Get passenger profile", description = "Returns preferences, contact info, and push notification tokens for the authenticated passenger")
    public ApiResponse<PassengerProfileResponse> getProfile(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        PassengerProfileResponse response = userService.getPassengerProfile(userPrincipal.getId());
        return ApiResponse.success("Profile retrieved", response);
    }

    @PutMapping
    @Operation(summary = "Update passenger profile", description = "Updates personal contact information, preferred language, and FCM push token")
    public ApiResponse<PassengerProfileResponse> updateProfile(@AuthenticationPrincipal UserPrincipal userPrincipal,
                                                               @RequestBody UpdatePassengerProfileRequest request) {
        PassengerProfileResponse response = userService.updatePassengerProfile(userPrincipal.getId(), request);
        return ApiResponse.success("Profile updated successfully", response);
    }
}
