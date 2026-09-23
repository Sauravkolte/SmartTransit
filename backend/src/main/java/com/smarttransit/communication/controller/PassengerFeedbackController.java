package com.smarttransit.communication.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.communication.dto.CreateFeedbackRequest;
import com.smarttransit.communication.dto.FeedbackResponse;
import com.smarttransit.communication.service.FeedbackService;
import com.smarttransit.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/passenger/feedback")
@PreAuthorize("hasAnyRole('PASSENGER', 'ADMIN')")
@Tag(name = "Passenger Feedback", description = "Endpoints for passengers to submit ratings and reviews for trips, buses, and drivers")
public class PassengerFeedbackController {

    private final FeedbackService feedbackService;

    public PassengerFeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Submit rating and feedback for a trip, bus, or driver")
    public ApiResponse<FeedbackResponse> submitFeedback(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateFeedbackRequest request) {
        FeedbackResponse response = feedbackService.createFeedback(principal.getId(), request);
        return ApiResponse.success("Feedback submitted successfully", response);
    }

    @GetMapping("/my-feedback")
    @Operation(summary = "Get all feedback reviews submitted by authenticated passenger")
    public ApiResponse<List<FeedbackResponse>> getMyFeedback(@AuthenticationPrincipal UserPrincipal principal) {
        List<FeedbackResponse> responses = feedbackService.getFeedbackByPassenger(principal.getId());
        return ApiResponse.success("Feedback retrieved successfully", responses);
    }
}
