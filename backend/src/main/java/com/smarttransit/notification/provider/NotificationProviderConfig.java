package com.smarttransit.notification.provider;

import com.smarttransit.notification.config.AppNotificationProperties;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

@Configuration
public class NotificationProviderConfig {

    private final AppNotificationProperties properties;

    public NotificationProviderConfig(AppNotificationProperties properties) {
        this.properties = properties;
    }

    @Bean
    public MockPushNotificationProvider mockPushNotificationProvider() {
        return new MockPushNotificationProvider();
    }

    @Bean
    @Primary
    @ConditionalOnMissingBean(PushNotificationProvider.class)
    public PushNotificationProvider pushNotificationProvider(MockPushNotificationProvider mockPushProvider) {
        if (properties.getFirebase().isEnabled()) {
            return new FirebasePushNotificationProvider(properties.getFirebase());
        }
        return mockPushProvider;
    }

    @Bean
    public MockSmsProvider mockSmsProvider() {
        return new MockSmsProvider();
    }

    @Bean
    @Primary
    @ConditionalOnMissingBean(SmsProvider.class)
    public SmsProvider smsProvider(MockSmsProvider mockSms) {
        if ("twilio".equalsIgnoreCase(properties.getSms().getProvider())) {
            return new TwilioSmsProvider(properties.getSms().getTwilio());
        }
        return mockSms;
    }
}
