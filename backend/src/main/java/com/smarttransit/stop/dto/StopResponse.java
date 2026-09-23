package com.smarttransit.stop.dto;

import com.smarttransit.entity.Stop;
import com.smarttransit.entity.StopStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public class StopResponse {

    private UUID id;
    private String stopName;
    private String stopCode;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private String address;
    private String landmark;
    private StopStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public StopResponse() {
    }

    public static StopResponse fromEntity(Stop stop) {
        StopResponse response = new StopResponse();
        response.setId(stop.getId());
        response.setStopName(stop.getStopName());
        response.setStopCode(stop.getStopCode());
        response.setLatitude(stop.getLatitude());
        response.setLongitude(stop.getLongitude());
        response.setAddress(stop.getAddress());
        response.setLandmark(stop.getLandmark());
        response.setStatus(stop.getStatus());
        response.setCreatedAt(stop.getCreatedAt());
        response.setUpdatedAt(stop.getUpdatedAt());
        return response;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getStopName() {
        return stopName;
    }

    public void setStopName(String stopName) {
        this.stopName = stopName;
    }

    public String getStopCode() {
        return stopCode;
    }

    public void setStopCode(String stopCode) {
        this.stopCode = stopCode;
    }

    public BigDecimal getLatitude() {
        return latitude;
    }

    public void setLatitude(BigDecimal latitude) {
        this.latitude = latitude;
    }

    public BigDecimal getLongitude() {
        return longitude;
    }

    public void setLongitude(BigDecimal longitude) {
        this.longitude = longitude;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getLandmark() {
        return landmark;
    }

    public void setLandmark(String landmark) {
        this.landmark = landmark;
    }

    public StopStatus getStatus() {
        return status;
    }

    public void setStatus(StopStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
