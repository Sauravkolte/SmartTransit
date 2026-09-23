package com.smarttransit.notification.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.notification.dto.SendPushRequest;
import com.smarttransit.notification.dto.SendSmsRequest;
import com.smarttransit.notification.dto.UnifiedNotificationRequest;
import com.smarttransit.notification.model.PushMessage;
import com.smarttransit.notification.model.PushResult;
import com.smarttransit.notification.model.SmsMessage;
import com.smarttransit.notification.model.SmsResult;
import com.smarttransit.notification.provider.MockPushNotificationProvider;
import com.smarttransit.notification.provider.MockSmsProvider;
import com.smarttransit.notification.service.NotificationDispatcherService;
import com.smarttransit.notification.service.PushNotificationService;
import com.smarttransit.notification.service.SmsNotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/notifications/dispatch")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Notification Dispatcher", description = "Endpoints for administrators to send test push notifications, SMS alerts, and trigger unified multi-channel dispatches")
public class AdminNotificationDispatchController {

    private final PushNotificationService pushNotificationService;
    private final SmsNotificationService smsNotificationService;
    private final NotificationDispatcherService notificationDispatcherService;
    private final MockPushNotificationProvider mockPushProvider;
    private final MockSmsProvider mockSmsProvider;

    public AdminNotificationDispatchController(PushNotificationService pushNotificationService,
                                               SmsNotificationService smsNotificationService,
                                               NotificationDispatcherService notificationDispatcherService,
                                               MockPushNotificationProvider mockPushProvider,
                                               MockSmsProvider mockSmsProvider) {
        this.pushNotificationService = pushNotificationService;
        this.smsNotificationService = smsNotificationService;
        this.notificationDispatcherService = notificationDispatcherService;
        this.mockPushProvider = mockPushProvider;
        this.mockSmsProvider = mockSmsProvider;
    }

    @PostMapping("/push")
    @Operation(summary = "Send push notification to specific device token, topic, or user ID")
    public ApiResponse<PushResult> sendPushNotification(@Valid @RequestBody SendPushRequest request) {
        PushResult result;
        if (request.getToken() != null && !request.getToken().isBlank()) {
            result = pushNotificationService.sendToToken(request.getToken(), request.getTitle(), request.getBody(), request.getData());
        } else if (request.getTopic() != null && !request.getTopic().isBlank()) {
            result = pushNotificationService.sendToTopic(request.getTopic(), request.getTitle(), request.getBody(), request.getData());
        } else if (request.getUserId() != null) {
            result = pushNotificationService.sendToUser(request.getUserId(), request.getTitle(), request.getBody(), request.getData());
        } else {
            return ApiResponse.error("At least one target (token, topic, or userId) must be specified");
        }
        return ApiResponse.success("Push notification dispatched", result);
    }

    @PostMapping("/sms")
    @Operation(summary = "Send SMS alert to specific phone number or user ID")
    public ApiResponse<SmsResult> sendSmsNotification(@Valid @RequestBody SendSmsRequest request) {
        SmsResult result;
        if (request.getPhoneNumber() != null && !request.getPhoneNumber().isBlank()) {
            result = smsNotificationService.sendSmsToPhone(request.getPhoneNumber(), request.getMessage(), request.getMessageType());
        } else if (request.getUserId() != null) {
            result = smsNotificationService.sendSmsToUser(request.getUserId(), request.getMessage(), request.getMessageType());
        } else {
            return ApiResponse.error("Either phoneNumber or userId must be specified");
        }
        return ApiResponse.success("SMS notification dispatched", result);
    }

    @PostMapping("/unified")
    @Operation(summary = "Dispatch notification across all channels (In-App, WebSocket, Push, SMS)")
    public ApiResponse<Map<String, Object>> dispatchUnified(@Valid @RequestBody UnifiedNotificationRequest request) {
        Map<String, Object> results = notificationDispatcherService.dispatch(
                request.getUserId(),
                request.getTitle(),
                request.getMessage(),
                request.getType(),
                request.getReferenceType(),
                request.getReferenceId(),
                request.getChannels(),
                request.getData()
        );
        return ApiResponse.success("Unified multi-channel notification dispatched", results);
    }

    @GetMapping("/push/history")
    @Operation(summary = "Get list of recently simulated/mocked push notifications")
    public ApiResponse<List<PushMessage>> getPushHistory() {
        return ApiResponse.success("Push history retrieved", mockPushProvider.getDispatchedMessages());
    }

    @GetMapping("/sms/history")
    @Operation(summary = "Get list of recently simulated/mocked SMS messages")
    public ApiResponse<List<SmsMessage>> getSmsHistory() {
        return ApiResponse.success("SMS history retrieved", mockSmsProvider.getDispatchedMessages());
    }
}
