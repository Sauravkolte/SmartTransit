package com.smarttransit.notification.provider;

import com.smarttransit.notification.model.PushMessage;
import com.smarttransit.notification.model.PushResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

public class MockPushNotificationProvider implements PushNotificationProvider {

    private static final Logger log = LoggerFactory.getLogger(MockPushNotificationProvider.class);

    private final List<PushMessage> dispatchedMessages = new CopyOnWriteArrayList<>();

    @Override
    public PushResult sendToToken(PushMessage message) {
        String msgId = "mock-push-" + UUID.randomUUID();
        dispatchedMessages.add(message);
        log.info("[MOCK-FCM] Push sent to token='{}' | title='{}' | body='{}' | data={}",
                message.getTargetToken(), message.getTitle(), message.getBody(), message.getData());
        return PushResult.success(msgId, message.getTargetToken());
    }

    @Override
    public PushResult sendToTopic(String topic, PushMessage message) {
        String msgId = "mock-push-topic-" + UUID.randomUUID();
        message.setTopic(topic);
        dispatchedMessages.add(message);
        log.info("[MOCK-FCM] Push broadcast to topic='{}' | title='{}' | body='{}'",
                topic, message.getTitle(), message.getBody());
        return PushResult.success(msgId, "topic:" + topic);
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
        return "MOCK_FIREBASE_PROVIDER";
    }

    public List<PushMessage> getDispatchedMessages() {
        return Collections.unmodifiableList(dispatchedMessages);
    }

    public void clear() {
        dispatchedMessages.clear();
    }
}
