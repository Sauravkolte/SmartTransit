package com.smarttransit.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class RegisterDeviceTokenRequest {

    @NotBlank(message = "Device token is required")
    @Size(max = 500, message = "Device token cannot exceed 500 characters")
    private String token;

    private String deviceType; // ANDROID, IOS, WEB

    public RegisterDeviceTokenRequest() {
    }

    public RegisterDeviceTokenRequest(String token) {
        this.token = token;
    }

    public RegisterDeviceTokenRequest(String token, String deviceType) {
        this.token = token;
        this.deviceType = deviceType;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getDeviceType() {
        return deviceType;
    }

    public void setDeviceType(String deviceType) {
        this.deviceType = deviceType;
    }
}
