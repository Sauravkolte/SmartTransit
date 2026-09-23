package com.smarttransit.communication.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.communication.dto.FeedbackResponse;
import com.smarttransit.communication.dto.RatingSummaryResponse;
import com.smarttransit.communication.service.FeedbackService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/feedback")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Feedback Management", description = "Endpoints for transit administrators to review passenger feedback, ratings, and vehicle/driver performance metrics")
public class AdminFeedbackController {

    private final FeedbackService feedbackService;

    public AdminFeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @GetMapping
    @Operation(summary = "Get paginated feedback across the transit system")
    public ApiResponse<Page<FeedbackResponse>> getAllFeedback(Pageable pageable) {
        Page<FeedbackResponse> responses = feedbackService.getAllFeedback(pageable);
        return ApiResponse.success("Feedback list retrieved successfully", responses);
    }

    @GetMapping("/trip/{tripId}")
    @Operation(summary = "Get feedback reviews for a specific trip")
    public ApiResponse<List<FeedbackResponse>> getFeedbackForTrip(@PathVariable UUID tripId) {
        List<FeedbackResponse> responses = feedbackService.getFeedbackForTrip(tripId);
        return ApiResponse.success("Trip feedback retrieved successfully", responses);
    }

    @GetMapping("/bus/{busId}")
    @Operation(summary = "Get feedback reviews for a specific bus")
    public ApiResponse<List<FeedbackResponse>> getFeedbackForBus(@PathVariable UUID busId) {
        List<FeedbackResponse> responses = feedbackService.getFeedbackForBus(busId);
        return ApiResponse.success("Bus feedback retrieved successfully", responses);
    }

    @GetMapping("/bus/{busId}/summary")
    @Operation(summary = "Get aggregate rating score and review count for a bus")
    public ApiResponse<RatingSummaryResponse> getBusRatingSummary(@PathVariable UUID busId) {
        RatingSummaryResponse summary = feedbackService.getBusRatingSummary(busId);
        return ApiResponse.success("Bus rating summary retrieved successfully", summary);
    }

    @GetMapping("/driver/{driverId}")
    @Operation(summary = "Get feedback reviews for a specific driver")
    public ApiResponse<List<FeedbackResponse>> getFeedbackForDriver(@PathVariable UUID driverId) {
        List<FeedbackResponse> responses = feedbackService.getFeedbackForDriver(driverId);
        return ApiResponse.success("Driver feedback retrieved successfully", responses);
    }

    @GetMapping("/driver/{driverId}/summary")
    @Operation(summary = "Get aggregate rating score and review count for a driver")
    public ApiResponse<RatingSummaryResponse> getDriverRatingSummary(@PathVariable UUID driverId) {
        RatingSummaryResponse summary = feedbackService.getDriverRatingSummary(driverId);
        return ApiResponse.success("Driver rating summary retrieved successfully", summary);
    }
}
