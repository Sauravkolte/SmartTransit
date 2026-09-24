package com.smarttransit.driver.data.model;

import com.google.gson.annotations.SerializedName;

public class EmergencyAlertRequest {

    @SerializedName("alertType")
    private String alertType; // ACCIDENT, BREAKDOWN, MEDICAL, SECURITY, ROUTE_BLOCKAGE, OTHER

    @SerializedName("severity")
    private String severity; // CRITICAL, HIGH, MEDIUM, LOW

    @SerializedName("description")
    private String description;

    @SerializedName("latitude")
    private Double latitude;

    @SerializedName("longitude")
    private Double longitude;

    @SerializedName("speedAtAlert")
    private Double speedAtAlert;

    @SerializedName("busId")
    private String busId;

    @SerializedName("tripId")
    private String tripId;

    public EmergencyAlertRequest() {}

    public EmergencyAlertRequest(String alertType, String severity, String description,
                                 Double latitude, Double longitude, Double speedAtAlert,
                                 String busId, String tripId) {
        this.alertType = alertType;
        this.severity = severity != null ? severity : "HIGH";
        this.description = description;
        this.latitude = latitude;
        this.longitude = longitude;
        this.speedAtAlert = speedAtAlert;
        this.busId = busId;
        this.tripId = tripId;
    }

    public String getAlertType() {
        return alertType;
    }

    public void setAlertType(String alertType) {
        this.alertType = alertType;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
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

    public Double getSpeedAtAlert() {
        return speedAtAlert;
    }

    public void setSpeedAtAlert(Double speedAtAlert) {
        this.speedAtAlert = speedAtAlert;
    }

    public String getBusId() {
        return busId;
    }

    public void setBusId(String busId) {
        this.busId = busId;
    }

    public String getTripId() {
        return tripId;
    }

    public void setTripId(String tripId) {
        this.tripId = tripId;
    }
}
