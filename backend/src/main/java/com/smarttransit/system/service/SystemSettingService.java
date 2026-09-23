package com.smarttransit.system.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.entity.SettingDataType;
import com.smarttransit.entity.SystemSetting;
import com.smarttransit.entity.User;
import com.smarttransit.exception.BadRequestException;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.SystemSettingRepository;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.system.dto.CreateSettingRequest;
import com.smarttransit.system.dto.SystemSettingResponse;
import com.smarttransit.system.dto.UpdateSettingRequest;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class SystemSettingService {

    private static final Logger log = LoggerFactory.getLogger(SystemSettingService.class);

    private final SystemSettingRepository systemSettingRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    public SystemSettingService(SystemSettingRepository systemSettingRepository,
                                UserRepository userRepository,
                                AuditLogService auditLogService,
                                ObjectMapper objectMapper) {
        this.systemSettingRepository = systemSettingRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<SystemSettingResponse> getAllSettings() {
        return systemSettingRepository.findAllByOrderBySettingKeyAsc()
                .stream()
                .map(SystemSettingResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SystemSettingResponse getSettingByKey(String key) {
        SystemSetting setting = systemSettingRepository.findBySettingKey(key)
                .orElseThrow(() -> new ResourceNotFoundException("SystemSetting", "settingKey", key));
        return SystemSettingResponse.from(setting);
    }

    @Transactional(readOnly = true)
    public String getSettingValue(String key, String defaultValue) {
        return systemSettingRepository.findBySettingKey(key)
                .map(SystemSetting::getSettingValue)
                .orElse(defaultValue);
    }

    @Transactional(readOnly = true)
    public int getIntValue(String key, int defaultValue) {
        return systemSettingRepository.findBySettingKey(key)
                .map(s -> {
                    try {
                        return Integer.parseInt(s.getSettingValue().trim());
                    } catch (NumberFormatException e) {
                        log.warn("Invalid integer setting for key '{}': {}", key, s.getSettingValue());
                        return defaultValue;
                    }
                })
                .orElse(defaultValue);
    }

    @Transactional(readOnly = true)
    public double getDoubleValue(String key, double defaultValue) {
        return systemSettingRepository.findBySettingKey(key)
                .map(s -> {
                    try {
                        return Double.parseDouble(s.getSettingValue().trim());
                    } catch (NumberFormatException e) {
                        log.warn("Invalid decimal setting for key '{}': {}", key, s.getSettingValue());
                        return defaultValue;
                    }
                })
                .orElse(defaultValue);
    }

    @Transactional(readOnly = true)
    public boolean getBooleanValue(String key, boolean defaultValue) {
        return systemSettingRepository.findBySettingKey(key)
                .map(s -> "true".equalsIgnoreCase(s.getSettingValue().trim()) || "1".equals(s.getSettingValue().trim()))
                .orElse(defaultValue);
    }

    @Transactional
    public SystemSettingResponse updateSetting(String key, UpdateSettingRequest request, UUID adminUserId, HttpServletRequest httpRequest) {
        SystemSetting setting = systemSettingRepository.findBySettingKey(key)
                .orElseThrow(() -> new ResourceNotFoundException("SystemSetting", "settingKey", key));

        validateValue(request.getSettingValue(), setting.getDataType());

        String oldValue = setting.getSettingValue();
        setting.setSettingValue(request.getSettingValue().trim());

        if (request.getDescription() != null && !request.getDescription().isBlank()) {
            setting.setDescription(request.getDescription().trim());
        }

        if (adminUserId != null) {
            User admin = userRepository.findById(adminUserId).orElse(null);
            setting.setUpdatedBy(admin);
        }

        SystemSetting saved = systemSettingRepository.save(setting);

        auditLogService.logAction(
                adminUserId,
                "UPDATE_SETTING",
                "SYSTEM_SETTING",
                key,
                oldValue,
                saved.getSettingValue(),
                httpRequest
        );

        return SystemSettingResponse.from(saved);
    }

    @Transactional
    public SystemSettingResponse createSetting(CreateSettingRequest request, UUID adminUserId, HttpServletRequest httpRequest) {
        String key = request.getSettingKey().trim();
        if (systemSettingRepository.existsBySettingKey(key)) {
            throw new BadRequestException("Setting key already exists: " + key);
        }

        validateValue(request.getSettingValue(), request.getDataType());

        SystemSetting setting = new SystemSetting(
                key,
                request.getSettingValue().trim(),
                request.getDataType(),
                request.getDescription() != null ? request.getDescription().trim() : null
        );

        if (adminUserId != null) {
            User admin = userRepository.findById(adminUserId).orElse(null);
            setting.setUpdatedBy(admin);
        }

        SystemSetting saved = systemSettingRepository.save(setting);

        auditLogService.logAction(
                adminUserId,
                "CREATE_SETTING",
                "SYSTEM_SETTING",
                key,
                null,
                saved.getSettingValue(),
                httpRequest
        );

        return SystemSettingResponse.from(saved);
    }

    public void validateValue(String value, SettingDataType dataType) {
        if (value == null || value.trim().isEmpty()) {
            throw new BadRequestException("Setting value cannot be empty");
        }
        String trimmed = value.trim();
        switch (dataType) {
            case INTEGER -> {
                try {
                    Integer.parseInt(trimmed);
                } catch (NumberFormatException e) {
                    throw new BadRequestException("Invalid integer value: '" + value + "' for INTEGER setting");
                }
            }
            case DECIMAL -> {
                try {
                    Double.parseDouble(trimmed);
                } catch (NumberFormatException e) {
                    throw new BadRequestException("Invalid decimal value: '" + value + "' for DECIMAL setting");
                }
            }
            case BOOLEAN -> {
                if (!trimmed.equalsIgnoreCase("true") && !trimmed.equalsIgnoreCase("false")
                        && !trimmed.equals("1") && !trimmed.equals("0")) {
                    throw new BadRequestException("Invalid boolean value: '" + value + "'. Expected 'true' or 'false'");
                }
            }
            case JSON -> {
                try {
                    objectMapper.readTree(trimmed);
                } catch (JsonProcessingException e) {
                    throw new BadRequestException("Invalid JSON value: " + e.getMessage());
                }
            }
            case STRING -> {
                // String accepts any non-empty value
            }
        }
    }
}
