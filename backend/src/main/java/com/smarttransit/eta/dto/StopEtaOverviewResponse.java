package com.smarttransit.eta.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class StopEtaOverviewResponse implements Serializable {

    private static final long serialVersionUID = 1L;

    private UUID stopId;
    private String stopName;
    private String stopCode;
    private List<StopArrivalDto> arrivals = new ArrayList<>();

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime lastUpdated;

    public StopEtaOverviewResponse() {
    }

    public StopEtaOverviewResponse(UUID stopId, String stopName, String stopCode,
                                   List<StopArrivalDto> arrivals, LocalDateTime lastUpdated) {
        this.stopId = stopId;
        this.stopName = stopName;
        this.stopCode = stopCode;
        this.arrivals = arrivals != null ? arrivals : new ArrayList<>();
        this.lastUpdated = lastUpdated;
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

    public List<StopArrivalDto> getArrivals() {
        return arrivals;
    }

    public void setArrivals(List<StopArrivalDto> arrivals) {
        this.arrivals = arrivals;
    }

    public LocalDateTime getLastUpdated() {
        return lastUpdated;
    }

    public void setLastUpdated(LocalDateTime lastUpdated) {
        this.lastUpdated = lastUpdated;
    }
}
