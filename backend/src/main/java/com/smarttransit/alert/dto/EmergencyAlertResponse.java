package com.smarttransit.alert.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.smarttransit.entity.AlertSeverity;
import com.smarttransit.entity.AlertType;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public class EmergencyAlertResponse {

    private UUID id;
    private UUID busId;
    private String busNumber;
    private String registrationNumber;

    private UUID driverId;
    private String driverName;

    private UUID tripId;
    private String routeNumber;

    private AlertType alertType;
    private AlertSeverity severity;
    private String description;

    private BigDecimal latitude;
    private BigDecimal longitude;
    private BigDecimal speedAtAlert;

    private boolean resolved;
    private UUID resolvedById;
    private String resolvedByName;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime resolvedAt;

    private String resolutionNotes;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    public EmergencyAlertResponse() {
    }

    public EmergencyAlertResponse(UUID id, UUID busId, String busNumber, String registrationNumber,
                                  UUID driverId, String driverName, UUID tripId, String routeNumber,
                                  AlertType alertType, AlertSeverity severity, String description,
                                  BigDecimal latitude, BigDecimal longitude, BigDecimal speedAtAlert,
                                  boolean resolved, UUID resolvedById, String resolvedByName,
                                  LocalDateTime resolvedAt, String resolutionNotes,
                                  LocalDateTime createdAt) {
        this.id = id;
        this.busId = busId;
        this.busNumber = busNumber;
        this.registrationNumber = registrationNumber;
        this.driverId = driverId;
        this.driverName = driverName;
        this.tripId = tripId;
        this.routeNumber = routeNumber;
        this.alertType = alertType;
        this.severity = severity;
        this.description = description;
        this.latitude = latitude;
        this.longitude = longitude;
        this.speedAtAlert = speedAtAlert;
        this.resolved = resolved;
        this.resolvedById = resolvedById;
        this.resolvedByName = resolvedByName;
        this.resolvedAt = resolvedAt;
        this.resolutionNotes = resolutionNotes;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getBusId() {
        return busId;
    }

    public void setBusId(UUID busId) {
        this.busId = busId;
    }

    public String getBusNumber() {
        return busNumber;
    }

    public void setBusNumber(String busNumber) {
        this.busNumber = busNumber;
    }

    public String getRegistrationNumber() {
        return registrationNumber;
    }

    public void setRegistrationNumber(String registrationNumber) {
        this.registrationNumber = registrationNumber;
    }

    public UUID getDriverId() {
        return driverId;
    }

    public void setDriverId(UUID driverId) {
        this.driverId = driverId;
    }

    public String getDriverName() {
        return driverName;
    }

    public void setDriverName(String driverName) {
        this.driverName = driverName;
    }

    public UUID getTripId() {
        return tripId;
    }

    public void setTripId(UUID tripId) {
        this.tripId = tripId;
    }

    public String getRouteNumber() {
        return routeNumber;
    }

    public void setRouteNumber(String routeNumber) {
        this.routeNumber = routeNumber;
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

    public boolean isResolved() {
        return resolved;
    }

    public void setResolved(boolean resolved) {
        this.resolved = resolved;
    }

    public UUID getResolvedById() {
        return resolvedById;
    }

    public void setResolvedById(UUID resolvedById) {
        this.resolvedById = resolvedById;
    }

    public String getResolvedByName() {
        return resolvedByName;
    }

    public void setResolvedByName(String resolvedByName) {
        this.resolvedByName = resolvedByName;
    }

    public LocalDateTime getResolvedAt() {
        return resolvedAt;
    }

    public void setResolvedAt(LocalDateTime resolvedAt) {
        this.resolvedAt = resolvedAt;
    }

    public String getResolutionNotes() {
        return resolutionNotes;
    }

    public void setResolutionNotes(String resolutionNotes) {
        this.resolutionNotes = resolutionNotes;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
