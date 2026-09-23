package com.smarttransit.eta.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class TripEtaResponse implements Serializable {

    private static final long serialVersionUID = 1L;

    private UUID tripId;
    private UUID busId;
    private String busNumber;
    private String registrationNumber;

    private UUID routeId;
    private String routeNumber;
    private String routeName;

    private BigDecimal currentSpeed;
    private int delayMinutes;

    private StopEtaDto nextStop;
    private List<StopEtaDto> remainingStops = new ArrayList<>();

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime lastUpdated;

    public TripEtaResponse() {
    }

    public TripEtaResponse(UUID tripId, UUID busId, String busNumber, String registrationNumber,
                           UUID routeId, String routeNumber, String routeName,
                           BigDecimal currentSpeed, int delayMinutes,
                           StopEtaDto nextStop, List<StopEtaDto> remainingStops,
                           LocalDateTime lastUpdated) {
        this.tripId = tripId;
        this.busId = busId;
        this.busNumber = busNumber;
        this.registrationNumber = registrationNumber;
        this.routeId = routeId;
        this.routeNumber = routeNumber;
        this.routeName = routeName;
        this.currentSpeed = currentSpeed;
        this.delayMinutes = delayMinutes;
        this.nextStop = nextStop;
        this.remainingStops = remainingStops != null ? remainingStops : new ArrayList<>();
        this.lastUpdated = lastUpdated;
    }

    public UUID getTripId() {
        return tripId;
    }

    public void setTripId(UUID tripId) {
        this.tripId = tripId;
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

    public BigDecimal getCurrentSpeed() {
        return currentSpeed;
    }

    public void setCurrentSpeed(BigDecimal currentSpeed) {
        this.currentSpeed = currentSpeed;
    }

    public int getDelayMinutes() {
        return delayMinutes;
    }

    public void setDelayMinutes(int delayMinutes) {
        this.delayMinutes = delayMinutes;
    }

    public StopEtaDto getNextStop() {
        return nextStop;
    }

    public void setNextStop(StopEtaDto nextStop) {
        this.nextStop = nextStop;
    }

    public List<StopEtaDto> getRemainingStops() {
        return remainingStops;
    }

    public void setRemainingStops(List<StopEtaDto> remainingStops) {
        this.remainingStops = remainingStops;
    }

    public LocalDateTime getLastUpdated() {
        return lastUpdated;
    }

    public void setLastUpdated(LocalDateTime lastUpdated) {
        this.lastUpdated = lastUpdated;
    }
}
