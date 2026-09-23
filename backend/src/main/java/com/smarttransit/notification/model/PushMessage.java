package com.smarttransit.notification.model;

import java.util.HashMap;
import java.util.Map;

public class PushMessage {

    private String targetToken;
    private String topic;
    private String title;
    private String body;
    private Map<String, String> data = new HashMap<>();
    private String priority = "HIGH";
    private String sound = "default";
    private String channelId = "smarttransit_alerts";

    public PushMessage() {
    }

    public PushMessage(String targetToken, String title, String body) {
        this.targetToken = targetToken;
        this.title = title;
        this.body = body;
    }

    public PushMessage(String targetToken, String title, String body, Map<String, String> data) {
        this.targetToken = targetToken;
        this.title = title;
        this.body = body;
        if (data != null) {
            this.data.putAll(data);
        }
    }

    public static PushMessage forTopic(String topic, String title, String body, Map<String, String> data) {
        PushMessage message = new PushMessage();
        message.setTopic(topic);
        message.setTitle(title);
        message.setBody(body);
        if (data != null) {
            message.setData(data);
        }
        return message;
    }

    public String getTargetToken() {
        return targetToken;
    }

    public void setTargetToken(String targetToken) {
        this.targetToken = targetToken;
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

    public void addData(String key, String value) {
        this.data.put(key, value);
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public String getSound() {
        return sound;
    }

    public void setSound(String sound) {
        this.sound = sound;
    }

    public String getChannelId() {
        return channelId;
    }

    public void setChannelId(String channelId) {
        this.channelId = channelId;
    }
}
