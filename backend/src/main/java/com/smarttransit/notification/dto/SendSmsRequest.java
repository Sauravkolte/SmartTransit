package com.smarttransit.notification.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.UUID;

public class SendSmsRequest {

    private UUID userId;
    private String phoneNumber;

    @NotBlank(message = "Message text is required")
    private String message;

    private String messageType = "ALERT";

    public SendSmsRequest() {
    }

    public SendSmsRequest(String phoneNumber, String message) {
        this.phoneNumber = phoneNumber;
        this.message = message;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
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
}
