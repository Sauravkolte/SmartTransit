package com.smarttransit.trip.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.UUID;

public class CreateTripRequest {

    @NotNull(message = "Bus ID is required")
    private UUID busId;

    @NotNull(message = "Driver ID is required")
    private UUID driverId;

    @NotNull(message = "Route ID is required")
    private UUID routeId;

    @NotNull(message = "Scheduled start time is required")
    private LocalDateTime scheduledStartTime;

    private String notes;

    public CreateTripRequest() {
    }

    public CreateTripRequest(UUID busId, UUID driverId, UUID routeId, LocalDateTime scheduledStartTime, String notes) {
        this.busId = busId;
        this.driverId = driverId;
        this.routeId = routeId;
        this.scheduledStartTime = scheduledStartTime;
        this.notes = notes;
    }

    public UUID getBusId() {
        return busId;
    }

    public void setBusId(UUID busId) {
        this.busId = busId;
    }

    public UUID getDriverId() {
        return driverId;
    }

    public void setDriverId(UUID driverId) {
        this.driverId = driverId;
    }

    public UUID getRouteId() {
        return routeId;
    }

    public void setRouteId(UUID routeId) {
        this.routeId = routeId;
    }

    public LocalDateTime getScheduledStartTime() {
        return scheduledStartTime;
    }

    public void setScheduledStartTime(LocalDateTime scheduledStartTime) {
        this.scheduledStartTime = scheduledStartTime;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
