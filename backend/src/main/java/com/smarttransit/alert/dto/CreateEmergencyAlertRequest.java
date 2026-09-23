package com.smarttransit.alert.dto;

import com.smarttransit.entity.AlertSeverity;
import com.smarttransit.entity.AlertType;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public class CreateEmergencyAlertRequest {

    @NotNull(message = "Alert type is required")
    private AlertType alertType;

    private AlertSeverity severity = AlertSeverity.HIGH;

    private String description;

    private BigDecimal latitude;
    private BigDecimal longitude;
    private BigDecimal speedAtAlert;

    private UUID busId;
    private UUID tripId;

    public CreateEmergencyAlertRequest() {
    }

    public CreateEmergencyAlertRequest(AlertType alertType, AlertSeverity severity, String description,
                                      BigDecimal latitude, BigDecimal longitude, BigDecimal speedAtAlert,
                                      UUID busId, UUID tripId) {
        this.alertType = alertType;
        this.severity = severity != null ? severity : AlertSeverity.HIGH;
        this.description = description;
        this.latitude = latitude;
        this.longitude = longitude;
        this.speedAtAlert = speedAtAlert;
        this.busId = busId;
        this.tripId = tripId;
    }

    public AlertType getAlertType() {
        return alertType;
    }

    public void setAlertType(AlertType alertType) {
        this.alertType = alertType;
    }

    public AlertSeverity getSeverity() {
        return severity;
    }

    public void setSeverity(AlertSeverity severity) {
        this.severity = severity;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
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

    public BigDecimal getSpeedAtAlert() {
        return speedAtAlert;
    }

    public void setSpeedAtAlert(BigDecimal speedAtAlert) {
        this.speedAtAlert = speedAtAlert;
    }

    public UUID getBusId() {
        return busId;
    }

    public void setBusId(UUID busId) {
        this.busId = busId;
    }

    public UUID getTripId() {
        return tripId;
    }

    public void setTripId(UUID tripId) {
        this.tripId = tripId;
    }
}
