package com.smarttransit.tracking.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.smarttransit.entity.TripStatus;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public class LiveBusLocationDto implements Serializable {

    private static final long serialVersionUID = 1L;

    private UUID busId;
    private String busNumber;
    private String registrationNumber;

    private UUID driverId;
    private String driverName;

    private UUID tripId;
    private TripStatus tripStatus;

    private UUID routeId;
    private String routeNumber;
    private String routeName;

    private BigDecimal latitude;
    private BigDecimal longitude;
    private BigDecimal speed;
    private BigDecimal bearing;
    private BigDecimal accuracy;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime recordedAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;

    public LiveBusLocationDto() {
    }

    public LiveBusLocationDto(UUID busId, String busNumber, String registrationNumber,
                              UUID driverId, String driverName, UUID tripId, TripStatus tripStatus,
                              UUID routeId, String routeNumber, String routeName,
                              BigDecimal latitude, BigDecimal longitude, BigDecimal speed,
                              BigDecimal bearing, BigDecimal accuracy,
                              LocalDateTime recordedAt, LocalDateTime updatedAt) {
        this.busId = busId;
        this.busNumber = busNumber;
        this.registrationNumber = registrationNumber;
        this.driverId = driverId;
        this.driverName = driverName;
        this.tripId = tripId;
        this.tripStatus = tripStatus;
        this.routeId = routeId;
        this.routeNumber = routeNumber;
        this.routeName = routeName;
        this.latitude = latitude;
        this.longitude = longitude;
        this.speed = speed;
        this.bearing = bearing;
        this.accuracy = accuracy;
        this.recordedAt = recordedAt;
        this.updatedAt = updatedAt;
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

    public String getLicensePlate() {
        return registrationNumber;
    }

    public void setLicensePlate(String licensePlate) {
        this.registrationNumber = licensePlate;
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

    public TripStatus getTripStatus() {
        return tripStatus;
    }

    public void setTripStatus(TripStatus tripStatus) {
        this.tripStatus = tripStatus;
    }

    public UUID getRouteId() {
        return routeId;
    }

    public void setRouteId(UUID routeId) {
        this.routeId = routeId;
    }

    public String getRouteNumber() {
        return routeNumber;
    }

    public void setRouteNumber(String routeNumber) {
        this.routeNumber = routeNumber;
    }

    public String getRouteName() {
        return routeName;
    }

    public void setRouteName(String routeName) {
        this.routeName = routeName;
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

    public BigDecimal getSpeed() {
        return speed;
    }

    public void setSpeed(BigDecimal speed) {
        this.speed = speed;
    }

    public BigDecimal getBearing() {
        return bearing;
    }

    public void setBearing(BigDecimal bearing) {
        this.bearing = bearing;
    }

    public BigDecimal getAccuracy() {
        return accuracy;
    }

    public void setAccuracy(BigDecimal accuracy) {
        this.accuracy = accuracy;
    }

    public LocalDateTime getRecordedAt() {
        return recordedAt;
    }

    public void setRecordedAt(LocalDateTime recordedAt) {
        this.recordedAt = recordedAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
