package com.smarttransit.notification.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "app")
public class AppNotificationProperties {

    private FirebaseProperties firebase = new FirebaseProperties();
    private SmsProperties sms = new SmsProperties();

    public FirebaseProperties getFirebase() {
        return firebase;
    }

    public void setFirebase(FirebaseProperties firebase) {
        this.firebase = firebase;
    }

    public SmsProperties getSms() {
        return sms;
    }

    public void setSms(SmsProperties sms) {
        this.sms = sms;
    }

    public static class FirebaseProperties {
        private boolean enabled = false;
        private String projectId = "smarttransit-app";
        private String credentialsPath = "";

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public String getProjectId() {
            return projectId;
        }

        public void setProjectId(String projectId) {
            this.projectId = projectId;
        }

        public String getCredentialsPath() {
            return credentialsPath;
        }

        public void setCredentialsPath(String credentialsPath) {
            this.credentialsPath = credentialsPath;
        }
    }

    public static class SmsProperties {
        private boolean enabled = false;
        private String provider = "mock";
        private TwilioProperties twilio = new TwilioProperties();

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public String getProvider() {
            return provider;
        }

        public void setProvider(String provider) {
            this.provider = provider;
        }

        public TwilioProperties getTwilio() {
            return twilio;
        }

        public void setTwilio(TwilioProperties twilio) {
            this.twilio = twilio;
        }
    }

    public static class TwilioProperties {
        private String accountSid = "";
        private String authToken = "";
        private String fromNumber = "+15005550006";

        public String getAccountSid() {
            return accountSid;
        }

        public void setAccountSid(String accountSid) {
            this.accountSid = accountSid;
        }

        public String getAuthToken() {
            return authToken;
        }

        public void setAuthToken(String authToken) {
            this.authToken = authToken;
        }

        public String getFromNumber() {
            return fromNumber;
        }

        public void setFromNumber(String fromNumber) {
            this.fromNumber = fromNumber;
        }
    }
}
