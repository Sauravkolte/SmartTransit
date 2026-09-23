package com.smarttransit.notification.provider;

import com.smarttransit.notification.model.SmsMessage;
import com.smarttransit.notification.model.SmsResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

public class MockSmsProvider implements SmsProvider {

    private static final Logger log = LoggerFactory.getLogger(MockSmsProvider.class);

    private final List<SmsMessage> dispatchedMessages = new CopyOnWriteArrayList<>();

    @Override
    public SmsResult sendSms(SmsMessage message) {
        if (message.getRecipientPhone() == null || message.getRecipientPhone().isBlank()) {
            return SmsResult.failure(message.getRecipientPhone(), "Recipient phone number is missing");
        }

        String messageId = "mock-sms-" + UUID.randomUUID();
        dispatchedMessages.add(message);
        log.info("[MOCK-SMS] Dispatched SMS to '{}' | Type='{}' | Message='{}'",
                message.getRecipientPhone(), message.getMessageType(), message.getMessage());
        return SmsResult.success(messageId, message.getRecipientPhone(), "SIMULATED");
    }

    @Override
    public String getProviderName() {
        return "MOCK_SMS_PROVIDER";
    }

    public List<SmsMessage> getDispatchedMessages() {
        return Collections.unmodifiableList(dispatchedMessages);
    }

    public void clear() {
        dispatchedMessages.clear();
    }
}
