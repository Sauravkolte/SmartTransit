package com.smarttransit.driver.data.model;

import com.google.gson.annotations.SerializedName;

public class RouteStopDto {

    @SerializedName("id")
    private String id;

    @SerializedName("stopId")
    private String stopId;

    @SerializedName("stopName")
    private String stopName;

    @SerializedName("stopCode")
    private String stopCode;

    @SerializedName("latitude")
    private double latitude;

    @SerializedName("longitude")
    private double longitude;

    @SerializedName("sequenceNumber")
    private int sequenceNumber;

    @SerializedName("distanceFromStartKm")
    private double distanceFromStartKm;

    @SerializedName("estimatedTimeFromStartMin")
    private int estimatedTimeFromStartMin;

    // Transient client-side status during active trip navigation
    private transient boolean visited = false;
    private transient boolean isCurrent = false;

    public RouteStopDto() {}

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getStopId() {
        return stopId;
    }

    public void setStopId(String stopId) {
        this.stopId = stopId;
    }

    public String getStopName() {
        return stopName;
    }

    public void setStopName(String stopName) {
        this.stopName = stopName;
    }

    public String getStopCode() {
        return stopCode;
    }

    public void setStopCode(String stopCode) {
        this.stopCode = stopCode;
    }

    public double getLatitude() {
        return latitude;
    }

    public void setLatitude(double latitude) {
        this.latitude = latitude;
    }

    public double getLongitude() {
        return longitude;
    }

    public void setLongitude(double longitude) {
        this.longitude = longitude;
    }

    public int getSequenceNumber() {
        return sequenceNumber;
    }

    public void setSequenceNumber(int sequenceNumber) {
        this.sequenceNumber = sequenceNumber;
    }

    public double getDistanceFromStartKm() {
        return distanceFromStartKm;
    }

    public void setDistanceFromStartKm(double distanceFromStartKm) {
        this.distanceFromStartKm = distanceFromStartKm;
    }

    public int getEstimatedTimeFromStartMin() {
        return estimatedTimeFromStartMin;
    }

    public void setEstimatedTimeFromStartMin(int estimatedTimeFromStartMin) {
        this.estimatedTimeFromStartMin = estimatedTimeFromStartMin;
    }

    public boolean isVisited() {
        return visited;
    }

    public void setVisited(boolean visited) {
        this.visited = visited;
    }

    public boolean isCurrent() {
        return isCurrent;
    }

    public void setCurrent(boolean current) {
        isCurrent = current;
    }
}
