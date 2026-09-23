package com.smarttransit.eta.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public class StopEtaDto implements Serializable {

    private static final long serialVersionUID = 1L;

    private UUID stopId;
    private String stopName;
    private String stopCode;
    private int sequenceNumber;
    private BigDecimal distanceKm;
    private int etaMinutes;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime estimatedArrivalTime;

    private String status; // PASSED, AT_STOP, APPROACHING, EN_ROUTE

    public StopEtaDto() {
    }

    public StopEtaDto(UUID stopId, String stopName, String stopCode, int sequenceNumber,
                      BigDecimal distanceKm, int etaMinutes, LocalDateTime estimatedArrivalTime,
                      String status) {
        this.stopId = stopId;
        this.stopName = stopName;
        this.stopCode = stopCode;
        this.sequenceNumber = sequenceNumber;
        this.distanceKm = distanceKm;
        this.etaMinutes = etaMinutes;
        this.estimatedArrivalTime = estimatedArrivalTime;
        this.status = status;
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

    public int getSequenceNumber() {
        return sequenceNumber;
    }

    public void setSequenceNumber(int sequenceNumber) {
        this.sequenceNumber = sequenceNumber;
    }

    public BigDecimal getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(BigDecimal distanceKm) {
        this.distanceKm = distanceKm;
    }

    public int getEtaMinutes() {
        return etaMinutes;
    }

    public void setEtaMinutes(int etaMinutes) {
        this.etaMinutes = etaMinutes;
    }

    public LocalDateTime getEstimatedArrivalTime() {
        return estimatedArrivalTime;
    }

    public void setEstimatedArrivalTime(LocalDateTime estimatedArrivalTime) {
        this.estimatedArrivalTime = estimatedArrivalTime;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
