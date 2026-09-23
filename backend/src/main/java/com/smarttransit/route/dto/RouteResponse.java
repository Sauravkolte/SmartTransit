package com.smarttransit.route.dto;

import com.smarttransit.entity.Route;
import com.smarttransit.entity.RouteStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public class RouteResponse {

    private UUID id;
    private String routeNumber;
    private String routeName;
    private String source;
    private String destination;
    private String description;
    private BigDecimal distanceKm;
    private Integer estimatedDurationMinutes;
    private RouteStatus status;
    private String colorCode;
    private int stopCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public RouteResponse() {
    }

    public static RouteResponse fromEntity(Route route) {
        RouteResponse response = new RouteResponse();
        response.setId(route.getId());
        response.setRouteNumber(route.getRouteNumber());
        response.setRouteName(route.getRouteName());
        response.setSource(route.getSource());
        response.setDestination(route.getDestination());
        response.setDescription(route.getDescription());
        response.setDistanceKm(route.getDistanceKm());
        response.setEstimatedDurationMinutes(route.getEstimatedDurationMinutes());
        response.setStatus(route.getStatus());
        response.setColorCode(route.getColorCode());
        response.setStopCount(route.getRouteStops() != null ? route.getRouteStops().size() : 0);
        response.setCreatedAt(route.getCreatedAt());
        response.setUpdatedAt(route.getUpdatedAt());
        return response;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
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

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(BigDecimal distanceKm) {
        this.distanceKm = distanceKm;
    }

    public Integer getEstimatedDurationMinutes() {
        return estimatedDurationMinutes;
    }

    public void setEstimatedDurationMinutes(Integer estimatedDurationMinutes) {
        this.estimatedDurationMinutes = estimatedDurationMinutes;
    }

    public RouteStatus getStatus() {
        return status;
    }

    public void setStatus(RouteStatus status) {
        this.status = status;
    }

    public String getColorCode() {
        return colorCode;
    }

    public void setColorCode(String colorCode) {
        this.colorCode = colorCode;
    }

    public int getStopCount() {
        return stopCount;
    }

    public void setStopCount(int stopCount) {
        this.stopCount = stopCount;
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
