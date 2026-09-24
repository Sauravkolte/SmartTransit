package com.smarttransit.auth.controller;

import com.smarttransit.auth.dto.AuthResponse;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.auth.dto.RegisterRequest;
import com.smarttransit.auth.dto.TokenRefreshRequest;
import com.smarttransit.auth.service.AuthService;
import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Endpoints for login, registration, token refresh, and profile retrieval")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    @Operation(summary = "User login", description = "Authenticates user credentials and returns JWT access and refresh tokens")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest loginRequest) {
        AuthResponse response = authService.login(loginRequest);
        return ApiResponse.success("Login successful", response);
    }

    @PostMapping("/register")
    @Operation(summary = "Passenger registration", description = "Registers a new passenger account and issues JWT tokens")
    public ApiResponse<AuthResponse> register(@Valid @RequestBody RegisterRequest registerRequest) {
        AuthResponse response = authService.register(registerRequest);
        return ApiResponse.success("Registration successful", response);
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refresh access token", description = "Issues a new JWT access token using a valid refresh token")
    public ApiResponse<AuthResponse> refreshToken(@Valid @RequestBody TokenRefreshRequest refreshRequest) {
        AuthResponse response = authService.refreshToken(refreshRequest);
        return ApiResponse.success("Token refreshed successfully", response);
    }

    @GetMapping("/me")
    @Operation(summary = "Get current user profile", description = "Returns the authenticated user details from the JWT token")
    public ApiResponse<Map<String, Object>> getCurrentUser(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", userPrincipal.getId());
        profile.put("email", userPrincipal.getUsername());
        profile.put("name", userPrincipal.getName());
        profile.put("roles", userPrincipal.getAuthorities());
        return ApiResponse.success("User profile retrieved", profile);
    }

    @PostMapping("/logout")
    @Operation(summary = "User logout", description = "Logs out user and instructs client to clear stored JWT tokens")
    public ApiResponse<Void> logout() {
        return ApiResponse.success("Logged out successfully", null);
    }
}
