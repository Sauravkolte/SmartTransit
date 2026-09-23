package com.smarttransit.notification.model;

public class SmsResult {

    private boolean success;
    private String messageId;
    private String recipientPhone;
    private String status; // DELIVERED, SENT, FAILED, SIMULATED
    private String errorDetails;

    public SmsResult() {
    }

    public SmsResult(boolean success, String messageId, String recipientPhone, String status, String errorDetails) {
        this.success = success;
        this.messageId = messageId;
        this.recipientPhone = recipientPhone;
        this.status = status;
        this.errorDetails = errorDetails;
    }

    public static SmsResult success(String messageId, String recipientPhone, String status) {
        return new SmsResult(true, messageId, recipientPhone, status, null);
    }

    public static SmsResult failure(String recipientPhone, String errorDetails) {
        return new SmsResult(false, null, recipientPhone, "FAILED", errorDetails);
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessageId() {
        return messageId;
    }

    public void setMessageId(String messageId) {
        this.messageId = messageId;
    }

    public String getRecipientPhone() {
        return recipientPhone;
    }

    public void setRecipientPhone(String recipientPhone) {
        this.recipientPhone = recipientPhone;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getErrorDetails() {
        return errorDetails;
    }

    public void setErrorDetails(String errorDetails) {
        this.errorDetails = errorDetails;
    }
}
