package com.smarttransit.system.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.entity.AuditLog;
import com.smarttransit.entity.User;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.AuditLogRepository;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.system.dto.AuditLogResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuditLogService {

    private static final Logger log = LoggerFactory.getLogger(AuditLogService.class);

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public AuditLogService(AuditLogRepository auditLogRepository,
                           UserRepository userRepository,
                           ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public AuditLog logAction(UUID userId, String action, String entityType, String entityId,
                              Object oldValue, Object newValue, HttpServletRequest request) {
        String ipAddress = null;
        String userAgent = null;
        if (request != null) {
            ipAddress = extractClientIp(request);
            userAgent = request.getHeader("User-Agent");
            if (userAgent != null && userAgent.length() > 500) {
                userAgent = userAgent.substring(0, 500);
            }
        }
        return logAction(userId, action, entityType, entityId, oldValue, newValue, ipAddress, userAgent);
    }

    @Transactional
    public AuditLog logAction(UUID userId, String action, String entityType, String entityId,
                              Object oldValue, Object newValue, String ipAddress, String userAgent) {
        User user = null;
        if (userId != null) {
            user = userRepository.findById(userId).orElse(null);
        }

        String oldJson = toJsonString(oldValue);
        String newJson = toJsonString(newValue);

        AuditLog auditLog = new AuditLog(user, action, entityType, entityId, oldJson, newJson, ipAddress, userAgent);
        AuditLog saved = auditLogRepository.save(auditLog);
        log.info("Audit log recorded: action={}, entityType={}, entityId={}, userId={}", action, entityType, entityId, userId);
        return saved;
    }

    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getAuditLogs(UUID userId, String entityType, String action, Pageable pageable) {
        Page<AuditLog> page;
        if (userId != null) {
            page = auditLogRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        } else if (entityType != null && !entityType.isBlank()) {
            page = auditLogRepository.findByEntityTypeOrderByCreatedAtDesc(entityType.toUpperCase(), pageable);
        } else if (action != null && !action.isBlank()) {
            page = auditLogRepository.findByActionOrderByCreatedAtDesc(action.toUpperCase(), pageable);
        } else {
            page = auditLogRepository.findAllByOrderByCreatedAtDesc(pageable);
        }
        return page.map(AuditLogResponse::from);
    }

    @Transactional(readOnly = true)
    public AuditLogResponse getAuditLogById(Long id) {
        AuditLog auditLog = auditLogRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("AuditLog", "id", id));
        return AuditLogResponse.from(auditLog);
    }

    private String extractClientIp(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isBlank() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("Proxy-Client-IP");
        }
        if (ip == null || ip.isBlank() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("WL-Proxy-Client-IP");
        }
        if (ip == null || ip.isBlank() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        if (ip != null && ip.contains(",")) {
            ip = ip.split(",")[0].trim();
        }
        if (ip != null && ip.length() > 45) {
            ip = ip.substring(0, 45);
        }
        return ip;
    }

    private String toJsonString(Object obj) {
        if (obj == null) {
            return null;
        }
        if (obj instanceof String str) {
            String trimmed = str.trim();
            if ((trimmed.startsWith("{") && trimmed.endsWith("}")) ||
                (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
                return trimmed;
            }
            try {
                return objectMapper.writeValueAsString(obj);
            } catch (JsonProcessingException e) {
                return "\"" + str.replace("\"", "\\\"") + "\"";
            }
        }
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize audit log value to JSON: {}", e.getMessage());
            return String.valueOf(obj);
        }
    }
}
