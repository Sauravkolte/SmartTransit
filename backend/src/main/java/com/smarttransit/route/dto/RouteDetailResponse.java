package com.smarttransit.route.dto;

import com.smarttransit.entity.Route;
import com.smarttransit.entity.RouteStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

public class RouteDetailResponse {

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
    private List<RouteStopResponse> stops = new ArrayList<>();
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public RouteDetailResponse() {
    }

    public static RouteDetailResponse fromEntity(Route route) {
        RouteDetailResponse response = new RouteDetailResponse();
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
        if (route.getRouteStops() != null) {
            response.setStops(route.getRouteStops().stream()
                    .map(RouteStopResponse::fromEntity)
                    .collect(Collectors.toList()));
        }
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

    public List<RouteStopResponse> getStops() {
        return stops;
    }

    public void setStops(List<RouteStopResponse> stops) {
        this.stops = stops;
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
