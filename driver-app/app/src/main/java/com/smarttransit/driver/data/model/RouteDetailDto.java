package com.smarttransit.driver.data.model;

import com.google.gson.annotations.SerializedName;
import java.util.List;

public class RouteDetailDto {

    @SerializedName("id")
    private String id;

    @SerializedName("routeNumber")
    private String routeNumber;

    @SerializedName("routeName")
    private String routeName;

    @SerializedName("source")
    private String source;

    @SerializedName("destination")
    private String destination;

    @SerializedName("distanceKm")
    private Double distanceKm;

    @SerializedName("estimatedDurationMinutes")
    private Integer estimatedDurationMinutes;

    @SerializedName("stops")
    private List<RouteStopDto> stops;

    public RouteDetailDto() {}

    public String getId() {
        return id;
    }

    public void setId(String id) {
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

    public Double getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(Double distanceKm) {
        this.distanceKm = distanceKm;
    }

    public Integer getEstimatedDurationMinutes() {
        return estimatedDurationMinutes;
    }

    public void setEstimatedDurationMinutes(Integer estimatedDurationMinutes) {
        this.estimatedDurationMinutes = estimatedDurationMinutes;
    }

    public List<RouteStopDto> getStops() {
        return stops;
    }

    public void setStops(List<RouteStopDto> stops) {
        this.stops = stops;
    }
}
