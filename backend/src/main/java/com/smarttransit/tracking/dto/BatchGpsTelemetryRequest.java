package com.smarttransit.tracking.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class BatchGpsTelemetryRequest {

    @NotEmpty(message = "Location list must not be empty")
    @Valid
    private List<GpsTelemetryIngestRequest> locations;

    public BatchGpsTelemetryRequest() {
    }

    public BatchGpsTelemetryRequest(List<GpsTelemetryIngestRequest> locations) {
        this.locations = locations;
    }

    public List<GpsTelemetryIngestRequest> getLocations() {
        return locations;
    }

    public void setLocations(List<GpsTelemetryIngestRequest> locations) {
        this.locations = locations;
    }
}
