package com.smarttransit.notification.service;

import com.smarttransit.communication.dto.CreateNotificationRequest;
import com.smarttransit.communication.dto.NotificationResponse;
import com.smarttransit.communication.service.NotificationService;
import com.smarttransit.entity.NotificationType;
import com.smarttransit.notification.model.NotificationChannel;
import com.smarttransit.notification.model.PushResult;
import com.smarttransit.notification.model.SmsResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@Transactional
public class NotificationDispatcherService {

    private static final Logger log = LoggerFactory.getLogger(NotificationDispatcherService.class);

    private final NotificationService notificationService;
    private final PushNotificationService pushNotificationService;
    private final SmsNotificationService smsNotificationService;

    public NotificationDispatcherService(NotificationService notificationService,
                                         PushNotificationService pushNotificationService,
                                         SmsNotificationService smsNotificationService) {
        this.notificationService = notificationService;
        this.pushNotificationService = pushNotificationService;
        this.smsNotificationService = smsNotificationService;
    }

    public Map<String, Object> dispatch(UUID userId,
                                        String title,
                                        String message,
                                        NotificationType type,
                                        String referenceType,
                                        UUID referenceId,
                                        Set<NotificationChannel> channels,
                                        Map<String, String> extraData) {
        Map<String, Object> dispatchResults = new HashMap<>();

        Set<NotificationChannel> activeChannels = channels;
        if (activeChannels == null || activeChannels.isEmpty()) {
            activeChannels = EnumSet.of(NotificationChannel.IN_APP, NotificationChannel.PUSH);
        }

        // 1. In-App Notification & WebSocket STOMP
        if (activeChannels.contains(NotificationChannel.IN_APP) || activeChannels.contains(NotificationChannel.WEBSOCKET)) {
            CreateNotificationRequest inAppReq = new CreateNotificationRequest(
                    userId, title, message, type != null ? type : NotificationType.INFO, referenceType, referenceId);
            NotificationResponse inAppRes = notificationService.sendNotification(userId, inAppReq);
            dispatchResults.put("inApp", inAppRes);
        }

        // 2. Mobile Push Notification (FCM)
        if (activeChannels.contains(NotificationChannel.PUSH)) {
            Map<String, String> pushData = extraData != null ? new HashMap<>(extraData) : new HashMap<>();
            if (referenceType != null) pushData.put("referenceType", referenceType);
            if (referenceId != null) pushData.put("referenceId", referenceId.toString());
            if (type != null) pushData.put("notificationType", type.name());

            PushResult pushResult = pushNotificationService.sendToUser(userId, title, message, pushData);
            dispatchResults.put("push", pushResult);
        }

        // 3. SMS Notification
        if (activeChannels.contains(NotificationChannel.SMS) || type == NotificationType.EMERGENCY) {
            SmsResult smsResult = smsNotificationService.sendSmsToUser(userId, "[" + title + "] " + message, type != null ? type.name() : "ALERT");
            dispatchResults.put("sms", smsResult);
        }

        log.info("Dispatched multi-channel notification to user {} across channels {}", userId, activeChannels);
        return dispatchResults;
    }

    public Map<String, Object> dispatchEmergencyAlert(UUID userId, String title, String message, UUID alertId) {
        return dispatch(
                userId,
                title,
                message,
                NotificationType.EMERGENCY,
                "EMERGENCY",
                alertId,
                EnumSet.allOf(NotificationChannel.class),
                Map.of("alertId", alertId != null ? alertId.toString() : "")
        );
    }

    public Map<String, Object> dispatchTripDelay(UUID userId, String routeName, int delayMinutes, UUID tripId) {
        String title = "Trip Delay Advisory: " + routeName;
        String message = "Your bus on " + routeName + " is currently delayed by approximately " + delayMinutes + " minutes due to traffic.";
        return dispatch(
                userId,
                title,
                message,
                NotificationType.TRIP_UPDATE,
                "TRIP",
                tripId,
                EnumSet.of(NotificationChannel.IN_APP, NotificationChannel.PUSH),
                Map.of("delayMinutes", String.valueOf(delayMinutes))
        );
    }
}
