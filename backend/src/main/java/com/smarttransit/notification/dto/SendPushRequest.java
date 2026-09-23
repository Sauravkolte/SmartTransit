package com.smarttransit.notification.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

public class SendPushRequest {

    private UUID userId;
    private String token;
    private String topic;

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Body is required")
    private String body;

    private Map<String, String> data = new HashMap<>();

    public SendPushRequest() {
    }

    public SendPushRequest(String title, String body) {
        this.title = title;
        this.body = body;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getTopic() {
        return topic;
    }

    public void setTopic(String topic) {
        this.topic = topic;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getBody() {
        return body;
    }

    public void setBody(String body) {
        this.body = body;
    }

    public Map<String, String> getData() {
        return data;
    }

    public void setData(Map<String, String> data) {
        this.data = data != null ? data : new HashMap<>();
    }
}
