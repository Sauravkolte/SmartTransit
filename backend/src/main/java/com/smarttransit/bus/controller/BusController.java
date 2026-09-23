package com.smarttransit.bus.controller;

import com.smarttransit.bus.dto.BusResponse;
import com.smarttransit.bus.service.BusService;
import com.smarttransit.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/buses")
@Tag(name = "Public Bus Operations", description = "Endpoints for passengers and drivers to view active bus fleet and details")
public class BusController {

    private final BusService busService;

    public BusController(BusService busService) {
        this.busService = busService;
    }

    @GetMapping("/active")
    @Operation(summary = "Get active buses", description = "Returns all active buses currently in service with latest GPS positions")
    public ApiResponse<List<BusResponse>> getActiveBuses() {
        List<BusResponse> activeBuses = busService.getActiveBuses();
        return ApiResponse.success("Active buses retrieved", activeBuses);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get bus by ID", description = "Retrieves information for a specific bus")
    public ApiResponse<BusResponse> getBusById(@PathVariable UUID id) {
        BusResponse response = busService.getBusById(id);
        return ApiResponse.success("Bus retrieved", response);
    }
}
