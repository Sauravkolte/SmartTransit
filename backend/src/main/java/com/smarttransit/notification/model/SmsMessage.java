package com.smarttransit.notification.model;

public class SmsMessage {

    private String recipientPhone;
    private String message;
    private String messageType = "ALERT"; // ALERT, SOS, OTP, DISPATCH
    private String referenceId;

    public SmsMessage() {
    }

    public SmsMessage(String recipientPhone, String message) {
        this.recipientPhone = recipientPhone;
        this.message = message;
    }

    public SmsMessage(String recipientPhone, String message, String messageType) {
        this.recipientPhone = recipientPhone;
        this.message = message;
        this.messageType = messageType;
    }

    public String getRecipientPhone() {
        return recipientPhone;
    }

    public void setRecipientPhone(String recipientPhone) {
        this.recipientPhone = recipientPhone;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getMessageType() {
        return messageType;
    }

    public void setMessageType(String messageType) {
        this.messageType = messageType;
    }

    public String getReferenceId() {
        return referenceId;
    }

    public void setReferenceId(String referenceId) {
        this.referenceId = referenceId;
    }
}
