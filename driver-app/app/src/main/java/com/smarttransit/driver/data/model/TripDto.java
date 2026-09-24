package com.smarttransit.driver.data.model;

import com.google.gson.annotations.SerializedName;

public class TripDto {

    @SerializedName("id")
    private String id;

    @SerializedName("busId")
    private String busId;

    @SerializedName("busNumber")
    private String busNumber;

    @SerializedName("registrationNumber")
    private String registrationNumber;

    @SerializedName("driverId")
    private String driverId;

    @SerializedName("driverName")
    private String driverName;

    @SerializedName("routeId")
    private String routeId;

    @SerializedName("routeNumber")
    private String routeNumber;

    @SerializedName("routeName")
    private String routeName;

    @SerializedName("source")
    private String source;

    @SerializedName("destination")
    private String destination;

    @SerializedName("status")
    private String status; // SCHEDULED, IN_PROGRESS, PAUSED, COMPLETED, CANCELLED

    @SerializedName("scheduledStartTime")
    private String scheduledStartTime;

    @SerializedName("actualStartTime")
    private String actualStartTime;

    @SerializedName("actualEndTime")
    private String actualEndTime;

    @SerializedName("distanceTravelledKm")
    private Double distanceTravelledKm;

    @SerializedName("durationMinutes")
    private Integer durationMinutes;

    @SerializedName("passengerCount")
    private Integer passengerCount;

    @SerializedName("delayMinutes")
    private Integer delayMinutes;

    @SerializedName("notes")
    private String notes;

    public TripDto() {}

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getBusId() {
        return busId;
    }

    public void setBusId(String busId) {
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

    public String getDriverId() {
        return driverId;
    }

    public void setDriverId(String driverId) {
        this.driverId = driverId;
    }

    public String getDriverName() {
        return driverName;
    }

    public void setDriverName(String driverName) {
        this.driverName = driverName;
    }

    public String getRouteId() {
        return routeId;
    }

    public void setRouteId(String routeId) {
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

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public String getDestination() {
        return destination;
    }

    public void setDestination(String destination) {
        this.destination = destination;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getScheduledStartTime() {
        return scheduledStartTime;
    }

    public void setScheduledStartTime(String scheduledStartTime) {
        this.scheduledStartTime = scheduledStartTime;
    }

    public String getActualStartTime() {
        return actualStartTime;
    }

    public void setActualStartTime(String actualStartTime) {
        this.actualStartTime = actualStartTime;
    }

    public String getActualEndTime() {
        return actualEndTime;
    }

    public void setActualEndTime(String actualEndTime) {
        this.actualEndTime = actualEndTime;
    }

    public Double getDistanceTravelledKm() {
        return distanceTravelledKm;
    }

    public void setDistanceTravelledKm(Double distanceTravelledKm) {
        this.distanceTravelledKm = distanceTravelledKm;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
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
