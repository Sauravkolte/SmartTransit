package com.smarttransit.system.dto;

import com.smarttransit.entity.SettingDataType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class CreateSettingRequest {

    @NotBlank(message = "Setting key cannot be blank")
    @Size(max = 100, message = "Setting key cannot exceed 100 characters")
    private String settingKey;

    @NotBlank(message = "Setting value cannot be blank")
    private String settingValue;

    @NotNull(message = "Data type cannot be null")
    private SettingDataType dataType;

    @Size(max = 500, message = "Description cannot exceed 500 characters")
    private String description;

    public CreateSettingRequest() {
    }

    public CreateSettingRequest(String settingKey, String settingValue, SettingDataType dataType, String description) {
        this.settingKey = settingKey;
        this.settingValue = settingValue;
        this.dataType = dataType;
        this.description = description;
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
}
