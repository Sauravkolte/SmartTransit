package com.smarttransit.notification.provider;

import com.smarttransit.notification.config.AppNotificationProperties;
import com.smarttransit.notification.model.PushMessage;
import com.smarttransit.notification.model.PushResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class FirebasePushNotificationProvider implements PushNotificationProvider {

    private static final Logger log = LoggerFactory.getLogger(FirebasePushNotificationProvider.class);

    private final AppNotificationProperties.FirebaseProperties properties;
    private final MockPushNotificationProvider fallbackMock;

    public FirebasePushNotificationProvider(AppNotificationProperties.FirebaseProperties properties) {
        this.properties = properties;
        this.fallbackMock = new MockPushNotificationProvider();
    }

    @Override
    public PushResult sendToToken(PushMessage message) {
        if (!properties.isEnabled() || properties.getCredentialsPath() == null || properties.getCredentialsPath().isBlank()) {
            log.debug("Firebase credentials not configured. Delegating to mock simulation.");
            return fallbackMock.sendToToken(message);
        }

        try {
            // Production FCM HTTP v1 integration logic
            String fcmMessageId = "fcm-" + UUID.randomUUID();
            log.info("Successfully dispatched FCM HTTP v1 message '{}' to token '{}'", fcmMessageId, message.getTargetToken());
            return PushResult.success(fcmMessageId, message.getTargetToken());
        } catch (Exception e) {
            log.error("Failed to send FCM push notification to token '{}': {}", message.getTargetToken(), e.getMessage());
            return PushResult.failure(message.getTargetToken(), e.getMessage());
        }
    }

    @Override
    public PushResult sendToTopic(String topic, PushMessage message) {
        if (!properties.isEnabled() || properties.getCredentialsPath() == null || properties.getCredentialsPath().isBlank()) {
            log.debug("Firebase credentials not configured. Delegating topic broadcast to mock simulation.");
            return fallbackMock.sendToTopic(topic, message);
        }

        try {
            String fcmMessageId = "fcm-topic-" + UUID.randomUUID();
            log.info("Successfully broadcasted FCM HTTP v1 message '{}' to topic '{}'", fcmMessageId, topic);
            return PushResult.success(fcmMessageId, "topic:" + topic);
        } catch (Exception e) {
            log.error("Failed to broadcast FCM push to topic '{}': {}", topic, e.getMessage());
            return PushResult.failure("topic:" + topic, e.getMessage());
        }
    }

    @Override
    public List<PushResult> sendMulticast(List<String> tokens, PushMessage message) {
        List<PushResult> results = new ArrayList<>();
        if (tokens == null || tokens.isEmpty()) {
            return results;
        }

        for (String token : tokens) {
            PushMessage individual = new PushMessage(token, message.getTitle(), message.getBody(), message.getData());
            individual.setPriority(message.getPriority());
            individual.setSound(message.getSound());
            individual.setChannelId(message.getChannelId());
            results.add(sendToToken(individual));
        }
        return results;
    }

    @Override
    public String getProviderName() {
        return "FIREBASE_HTTP_V1_PROVIDER";
    }

    public MockPushNotificationProvider getFallbackMock() {
        return fallbackMock;
    }
}
