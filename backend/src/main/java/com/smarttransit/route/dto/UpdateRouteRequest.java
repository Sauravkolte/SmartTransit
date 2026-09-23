package com.smarttransit.route.dto;

import com.smarttransit.entity.RouteStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class UpdateRouteRequest {

    @Size(max = 20, message = "Route number cannot exceed 20 characters")
    private String routeNumber;

    @Size(max = 200, message = "Route name cannot exceed 200 characters")
    private String routeName;

    @Size(max = 200, message = "Source cannot exceed 200 characters")
    private String source;

    @Size(max = 200, message = "Destination cannot exceed 200 characters")
    private String destination;

    private String description;

    @DecimalMin(value = "0.0", message = "Distance must be >= 0")
    private BigDecimal distanceKm;

    private Integer estimatedDurationMinutes;

    private RouteStatus status;

    @Size(max = 7, message = "Color code cannot exceed 7 characters")
    private String colorCode;

    public UpdateRouteRequest() {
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
}
