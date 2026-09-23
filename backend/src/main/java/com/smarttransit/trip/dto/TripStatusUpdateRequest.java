package com.smarttransit.trip.dto;

import com.smarttransit.entity.TripStatus;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public class TripStatusUpdateRequest {

    @NotNull(message = "Status is required")
    private TripStatus status;

    private BigDecimal latitude;
    private BigDecimal longitude;
    private BigDecimal distanceTravelledKm;
    private Integer passengerCount;
    private Integer delayMinutes;
    private String notes;

    public TripStatusUpdateRequest() {
    }

    public TripStatus getStatus() {
        return status;
    }

    public void setStatus(TripStatus status) {
        this.status = status;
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

    public BigDecimal getDistanceTravelledKm() {
        return distanceTravelledKm;
    }

    public void setDistanceTravelledKm(BigDecimal distanceTravelledKm) {
        this.distanceTravelledKm = distanceTravelledKm;
    }

    public Integer getPassengerCount() {
        return passengerCount;
    }

    public void setPassengerCount(Integer passengerCount) {
        this.passengerCount = passengerCount;
    }

    public Integer getDelayMinutes() {
        return delayMinutes;
    }

    public void setDelayMinutes(Integer delayMinutes) {
        this.delayMinutes = delayMinutes;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
