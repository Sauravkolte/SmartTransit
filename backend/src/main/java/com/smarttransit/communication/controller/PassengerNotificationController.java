package com.smarttransit.communication.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.communication.dto.NotificationResponse;
import com.smarttransit.communication.service.NotificationService;
import com.smarttransit.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/passenger/notifications")
@PreAuthorize("hasAnyRole('PASSENGER', 'ADMIN')")
@Tag(name = "Passenger Notifications", description = "Endpoints for passenger notifications, unread badges, and read receipts")
public class PassengerNotificationController {

    private final NotificationService notificationService;

    public PassengerNotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    @Operation(summary = "Get all notifications for authenticated passenger")
    public ApiResponse<List<NotificationResponse>> getNotifications(@AuthenticationPrincipal UserPrincipal principal) {
        List<NotificationResponse> responses = notificationService.getUserNotifications(principal.getId());
        return ApiResponse.success("Notifications retrieved successfully", responses);
    }

    @GetMapping("/unread")
    @Operation(summary = "Get unread notifications for authenticated passenger")
    public ApiResponse<List<NotificationResponse>> getUnreadNotifications(@AuthenticationPrincipal UserPrincipal principal) {
        List<NotificationResponse> responses = notificationService.getUnreadNotifications(principal.getId());
        return ApiResponse.success("Unread notifications retrieved successfully", responses);
    }

    @GetMapping("/unread/count")
    @Operation(summary = "Get unread notification count badge")
    public ApiResponse<Map<String, Long>> getUnreadCount(@AuthenticationPrincipal UserPrincipal principal) {
        long count = notificationService.getUnreadCount(principal.getId());
        return ApiResponse.success("Unread count retrieved successfully", Map.of("unreadCount", count));
    }

    @PatchMapping("/{id}/read")
    @Operation(summary = "Mark single notification as read")
    public ApiResponse<NotificationResponse> markAsRead(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        NotificationResponse response = notificationService.markAsRead(id, principal.getId());
        return ApiResponse.success("Notification marked as read", response);
    }

    @PostMapping("/read-all")
    @Operation(summary = "Mark all notifications as read")
    public ApiResponse<Map<String, Integer>> markAllAsRead(@AuthenticationPrincipal UserPrincipal principal) {
        int updated = notificationService.markAllAsRead(principal.getId());
        return ApiResponse.success("All notifications marked as read", Map.of("updatedCount", updated));
    }
}
