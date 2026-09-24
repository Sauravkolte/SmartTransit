package com.smarttransit.driver.data.model;

import com.google.gson.annotations.SerializedName;

public class DriverTripActionRequest {

    @SerializedName("latitude")
    private Double latitude;

    @SerializedName("longitude")
    private Double longitude;

    @SerializedName("distanceTravelledKm")
    private Double distanceTravelledKm;

    @SerializedName("passengerCount")
    private Integer passengerCount;

    @SerializedName("delayMinutes")
    private Integer delayMinutes;

    @SerializedName("notes")
    private String notes;

    public DriverTripActionRequest() {}

    public DriverTripActionRequest(Double latitude, Double longitude, Integer passengerCount, String notes) {
        this.latitude = latitude;
        this.longitude = longitude;
        this.passengerCount = passengerCount;
        this.notes = notes;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public Double getDistanceTravelledKm() {
        return distanceTravelledKm;
    }

    public void setDistanceTravelledKm(Double distanceTravelledKm) {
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
