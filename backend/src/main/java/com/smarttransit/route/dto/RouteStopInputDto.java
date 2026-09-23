package com.smarttransit.route.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.UUID;

public class RouteStopInputDto {

    @NotNull(message = "Stop ID is required")
    private UUID stopId;

    @Min(value = 1, message = "Sequence number must be at least 1")
    private int sequenceNumber;

    @DecimalMin(value = "0.0", message = "Distance from start must be >= 0")
    private BigDecimal distanceFromStartKm;

    @Min(value = 0, message = "Estimated time from start must be >= 0")
    private Integer estimatedTimeFromStartMin;

    public RouteStopInputDto() {
    }

    public RouteStopInputDto(UUID stopId, int sequenceNumber, BigDecimal distanceFromStartKm, Integer estimatedTimeFromStartMin) {
        this.stopId = stopId;
        this.sequenceNumber = sequenceNumber;
        this.distanceFromStartKm = distanceFromStartKm;
        this.estimatedTimeFromStartMin = estimatedTimeFromStartMin;
    }

    public UUID getStopId() {
        return stopId;
    }

    public void setStopId(UUID stopId) {
        this.stopId = stopId;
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
