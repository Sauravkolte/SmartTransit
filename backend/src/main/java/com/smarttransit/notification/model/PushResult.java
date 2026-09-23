package com.smarttransit.notification.model;

public class PushResult {

    private boolean success;
    private String messageId;
    private String recipient;
    private String errorDetails;

    public PushResult() {
    }

    public PushResult(boolean success, String messageId, String recipient, String errorDetails) {
        this.success = success;
        this.messageId = messageId;
        this.recipient = recipient;
        this.errorDetails = errorDetails;
    }

    public static PushResult success(String messageId, String recipient) {
        return new PushResult(true, messageId, recipient, null);
    }

    public static PushResult failure(String recipient, String errorDetails) {
        return new PushResult(false, null, recipient, errorDetails);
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

    public String getRecipient() {
        return recipient;
    }

    public void setRecipient(String recipient) {
        this.recipient = recipient;
    }

    public String getErrorDetails() {
        return errorDetails;
    }

    public void setErrorDetails(String errorDetails) {
        this.errorDetails = errorDetails;
    }
}
