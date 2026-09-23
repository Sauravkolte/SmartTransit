package com.smarttransit.analytics.controller;

import com.smarttransit.analytics.service.ReportExportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/reports")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Report Exports", description = "Endpoints for generating and downloading transit system operational CSV data exports")
public class AdminReportExportController {

    private final ReportExportService reportExportService;

    public AdminReportExportController(ReportExportService reportExportService) {
        this.reportExportService = reportExportService;
    }

    @GetMapping("/export/fleet")
    @Operation(summary = "Export fleet status and utilization as CSV")
    public ResponseEntity<byte[]> exportFleetReport() {
        byte[] csvData = reportExportService.generateFleetReportCsv();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"fleet_report.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csvData);
    }

    @GetMapping("/export/trips")
    @Operation(summary = "Export trip operations and on-time performance as CSV")
    public ResponseEntity<byte[]> exportTripReport() {
        byte[] csvData = reportExportService.generateTripReportCsv();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"trips_report.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csvData);
    }

    @GetMapping("/export/drivers")
    @Operation(summary = "Export driver safety and performance records as CSV")
    public ResponseEntity<byte[]> exportDriverReport() {
        byte[] csvData = reportExportService.generateDriverReportCsv();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"drivers_report.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csvData);
    }
}
