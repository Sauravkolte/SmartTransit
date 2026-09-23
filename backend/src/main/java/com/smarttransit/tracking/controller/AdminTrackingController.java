package com.smarttransit.tracking.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.tracking.dto.LiveBusLocationDto;
import com.smarttransit.tracking.service.TelemetryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/tracking")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Fleet Tracking", description = "Endpoints for administrators and dispatchers to monitor global fleet telemetry")
public class AdminTrackingController {

    private final TelemetryService telemetryService;

    public AdminTrackingController(TelemetryService telemetryService) {
        this.telemetryService = telemetryService;
    }

    @GetMapping("/fleet")
    @Operation(summary = "Get global active fleet tracking", description = "Retrieves live location data for all active buses currently in operation")
    public ApiResponse<List<LiveBusLocationDto>> getLiveFleet() {
        List<LiveBusLocationDto> response = telemetryService.getLiveFleet();
        return ApiResponse.success("Global fleet live telemetry retrieved", response);
    }
}
