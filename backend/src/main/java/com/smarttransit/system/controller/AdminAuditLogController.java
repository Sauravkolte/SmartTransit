package com.smarttransit.system.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.system.dto.AuditLogResponse;
import com.smarttransit.system.service.AuditLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/audit-logs")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin Audit Logs", description = "Endpoints for viewing and inspecting system and administrative action logs")
public class AdminAuditLogController {

    private final AuditLogService auditLogService;

    public AdminAuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping
    @Operation(summary = "List audit logs", description = "Retrieves paginated audit events with optional filters by user, entity type, or action")
    public ApiResponse<Page<AuditLogResponse>> getAuditLogs(
            @RequestParam(required = false) UUID userId,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) String action,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<AuditLogResponse> logs = auditLogService.getAuditLogs(userId, entityType, action, pageable);
        return ApiResponse.success("Audit logs retrieved successfully", logs);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get audit log details", description = "Retrieves a specific audit log record by ID")
    public ApiResponse<AuditLogResponse> getAuditLogById(@PathVariable Long id) {
        AuditLogResponse log = auditLogService.getAuditLogById(id);
        return ApiResponse.success("Audit log retrieved successfully", log);
    }
}
