package com.smarttransit.system.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.smarttransit.entity.SettingDataType;
import com.smarttransit.entity.SystemSetting;

import java.time.LocalDateTime;
import java.util.UUID;

public class SystemSettingResponse {

    private Integer id;
    private String settingKey;
    private String settingValue;
    private SettingDataType dataType;
    private String description;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;

    private UUID updatedBy;
    private String updatedByName;

    public SystemSettingResponse() {
    }

    public SystemSettingResponse(Integer id, String settingKey, String settingValue,
                                 SettingDataType dataType, String description,
                                 LocalDateTime updatedAt, UUID updatedBy, String updatedByName) {
        this.id = id;
        this.settingKey = settingKey;
        this.settingValue = settingValue;
        this.dataType = dataType;
        this.description = description;
        this.updatedAt = updatedAt;
        this.updatedBy = updatedBy;
        this.updatedByName = updatedByName;
    }

    public static SystemSettingResponse from(SystemSetting setting) {
        if (setting == null) {
            return null;
        }
        UUID updaterId = setting.getUpdatedBy() != null ? setting.getUpdatedBy().getId() : null;
        String updaterName = null;
        if (setting.getUpdatedBy() != null) {
            updaterName = setting.getUpdatedBy().getName();
            if (updaterName == null || updaterName.isBlank()) {
                updaterName = setting.getUpdatedBy().getEmail();
            }
        }
        return new SystemSettingResponse(
                setting.getId(),
                setting.getSettingKey(),
                setting.getSettingValue(),
                setting.getDataType(),
                setting.getDescription(),
                setting.getUpdatedAt(),
                updaterId,
                updaterName
        );
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getSettingKey() {
        return settingKey;
    }

    public void setSettingKey(String settingKey) {
        this.settingKey = settingKey;
    }

    public String getSettingValue() {
        return settingValue;
    }

    public void setSettingValue(String settingValue) {
        this.settingValue = settingValue;
    }

    public SettingDataType getDataType() {
        return dataType;
    }

    public void setDataType(SettingDataType dataType) {
        this.dataType = dataType;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public UUID getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(UUID updatedBy) {
        this.updatedBy = updatedBy;
    }

    public String getUpdatedByName() {
        return updatedByName;
    }

    public void setUpdatedByName(String updatedByName) {
        this.updatedByName = updatedByName;
    }
}
