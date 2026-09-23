package com.smarttransit.analytics.controller;

import com.smarttransit.analytics.dto.*;
import com.smarttransit.analytics.service.AnalyticsService;
import com.smarttransit.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/analytics")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Analytics", description = "Endpoints for executive and operational intelligence dashboards across the SmartTransit network")
public class AdminAnalyticsController {

    private final AnalyticsService analyticsService;

    public AdminAnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    @Operation(summary = "Get executive dashboard overview KPIs")
    public ApiResponse<SystemDashboardOverviewResponse> getOverview() {
        SystemDashboardOverviewResponse response = analyticsService.getOverview();
        return ApiResponse.success("Dashboard overview retrieved successfully", response);
    }

    @GetMapping("/fleet")
    @Operation(summary = "Get fleet utilization and vehicle breakdown analytics")
    public ApiResponse<FleetAnalyticsResponse> getFleetAnalytics() {
        FleetAnalyticsResponse response = analyticsService.getFleetAnalytics();
        return ApiResponse.success("Fleet analytics retrieved successfully", response);
    }

    @GetMapping("/trips")
    @Operation(summary = "Get trip on-time performance (OTP) and delay metrics")
    public ApiResponse<TripPerformanceAnalyticsResponse> getTripPerformanceAnalytics() {
        TripPerformanceAnalyticsResponse response = analyticsService.getTripPerformanceAnalytics();
        return ApiResponse.success("Trip performance analytics retrieved successfully", response);
    }

    @GetMapping("/drivers")
    @Operation(summary = "Get driver workforce, safety incident, and performance KPIs")
    public ApiResponse<DriverSafetyAnalyticsResponse> getDriverSafetyAnalytics() {
        DriverSafetyAnalyticsResponse response = analyticsService.getDriverSafetyAnalytics();
        return ApiResponse.success("Driver safety analytics retrieved successfully", response);
    }

    @GetMapping("/passengers")
    @Operation(summary = "Get passenger engagement, rating trends, and bookmark statistics")
    public ApiResponse<PassengerSatisfactionAnalyticsResponse> getPassengerSatisfactionAnalytics() {
        PassengerSatisfactionAnalyticsResponse response = analyticsService.getPassengerSatisfactionAnalytics();
        return ApiResponse.success("Passenger satisfaction analytics retrieved successfully", response);
    }
}
