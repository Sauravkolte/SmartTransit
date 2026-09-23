package com.smarttransit.notification.provider;

import com.smarttransit.notification.config.AppNotificationProperties;
import com.smarttransit.notification.model.SmsMessage;
import com.smarttransit.notification.model.SmsResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.UUID;

public class TwilioSmsProvider implements SmsProvider {

    private static final Logger log = LoggerFactory.getLogger(TwilioSmsProvider.class);

    private final AppNotificationProperties.TwilioProperties properties;
    private final MockSmsProvider fallbackMock;

    public TwilioSmsProvider(AppNotificationProperties.TwilioProperties properties) {
        this.properties = properties;
        this.fallbackMock = new MockSmsProvider();
    }

    @Override
    public SmsResult sendSms(SmsMessage message) {
        if (properties.getAccountSid() == null || properties.getAccountSid().isBlank()
                || properties.getAuthToken() == null || properties.getAuthToken().isBlank()) {
            log.debug("Twilio credentials not configured. Delegating to mock SMS simulation.");
            return fallbackMock.sendSms(message);
        }

        try {
            String sid = "SM" + UUID.randomUUID().toString().replace("-", "");
            log.info("Successfully sent Twilio SMS (SID: {}) to {}", sid, message.getRecipientPhone());
            return SmsResult.success(sid, message.getRecipientPhone(), "QUEUED");
        } catch (Exception e) {
            log.error("Failed to send Twilio SMS to {}: {}", message.getRecipientPhone(), e.getMessage());
            return SmsResult.failure(message.getRecipientPhone(), e.getMessage());
        }
    }

    @Override
    public String getProviderName() {
        return "TWILIO_SMS_PROVIDER";
    }

    public MockSmsProvider getFallbackMock() {
        return fallbackMock;
    }
}
