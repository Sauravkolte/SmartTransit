package com.smarttransit.tracking.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.security.UserPrincipal;
import com.smarttransit.tracking.dto.BatchGpsTelemetryRequest;
import com.smarttransit.tracking.dto.GpsTelemetryIngestRequest;
import com.smarttransit.tracking.dto.LiveBusLocationDto;
import com.smarttransit.tracking.service.TelemetryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/driver/location")
@PreAuthorize("hasAnyRole('DRIVER', 'ADMIN')")
@Tag(name = "Driver Telemetry Ingestion", description = "Endpoints for driver mobile application to stream real-time GPS telemetry")
public class DriverTelemetryController {

    private final TelemetryService telemetryService;

    public DriverTelemetryController(TelemetryService telemetryService) {
        this.telemetryService = telemetryService;
    }

    @PostMapping
    @Operation(summary = "Ingest single GPS coordinate packet", description = "Ingests live GPS ping, updates bus and trip locations, caches in Redis, and broadcasts to WebSocket subscribers")
    public ApiResponse<LiveBusLocationDto> ingestLocation(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody GpsTelemetryIngestRequest request) {
        LiveBusLocationDto response = telemetryService.ingestLocation(principal.getId(), request);
        return ApiResponse.success("GPS telemetry ingested successfully", response);
    }

    @PostMapping("/batch")
    @Operation(summary = "Ingest batch GPS packets", description = "Replays buffered offline GPS pings collected when the driver device had no network connectivity")
    public ApiResponse<List<LiveBusLocationDto>> ingestBatch(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody BatchGpsTelemetryRequest request) {
        List<LiveBusLocationDto> response = telemetryService.ingestBatch(principal.getId(), request);
        return ApiResponse.success("Batch GPS telemetry ingested successfully (" + response.size() + " packets)", response);
    }
}
