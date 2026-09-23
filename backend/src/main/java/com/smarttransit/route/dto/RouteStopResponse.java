package com.smarttransit.route.dto;

import com.smarttransit.entity.RouteStop;

import java.math.BigDecimal;
import java.util.UUID;

public class RouteStopResponse {

    private UUID id;
    private UUID stopId;
    private String stopName;
    private String stopCode;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private int sequenceNumber;
    private BigDecimal distanceFromStartKm;
    private Integer estimatedTimeFromStartMin;

    public RouteStopResponse() {
    }

    public static RouteStopResponse fromEntity(RouteStop rs) {
        RouteStopResponse response = new RouteStopResponse();
        response.setId(rs.getId());
        if (rs.getStop() != null) {
            response.setStopId(rs.getStop().getId());
            response.setStopName(rs.getStop().getStopName());
            response.setStopCode(rs.getStop().getStopCode());
            response.setLatitude(rs.getStop().getLatitude());
            response.setLongitude(rs.getStop().getLongitude());
        }
        response.setSequenceNumber(rs.getSequenceNumber());
        response.setDistanceFromStartKm(rs.getDistanceFromStartKm());
        response.setEstimatedTimeFromStartMin(rs.getEstimatedTimeFromStartMin());
        return response;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getStopId() {
        return stopId;
    }

    public void setStopId(UUID stopId) {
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

    public int getSequenceNumber() {
        return sequenceNumber;
    }

    public void setSequenceNumber(int sequenceNumber) {
        this.sequenceNumber = sequenceNumber;
    }

    public BigDecimal getDistanceFromStartKm() {
        return distanceFromStartKm;
    }

    public void setDistanceFromStartKm(BigDecimal distanceFromStartKm) {
        this.distanceFromStartKm = distanceFromStartKm;
    }

    public Integer getEstimatedTimeFromStartMin() {
        return estimatedTimeFromStartMin;
    }

    public void setEstimatedTimeFromStartMin(Integer estimatedTimeFromStartMin) {
        this.estimatedTimeFromStartMin = estimatedTimeFromStartMin;
    }
}
