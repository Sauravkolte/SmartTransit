package com.smarttransit.driver.dto;

import com.smarttransit.bus.dto.BusResponse;
import com.smarttransit.entity.Driver;
import com.smarttransit.entity.DriverStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public class DriverResponse {

    private UUID id;
    private UUID userId;
    private String name;
    private String email;
    private String phone;
    private String avatarUrl;
    private String licenseNumber;
    private LocalDate licenseExpiry;
    private String address;
    private LocalDate dateOfBirth;
    private String bloodGroup;
    private LocalDate joiningDate;
    private int experienceYears;
    private DriverStatus status;
    private BusResponse assignedBus;
    private String emergencyContactName;
    private String emergencyContactPhone;
    private String fcmToken;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public DriverResponse() {
    }

    public static DriverResponse fromEntity(Driver driver) {
        DriverResponse response = new DriverResponse();
        response.setId(driver.getId());
        if (driver.getUser() != null) {
            response.setUserId(driver.getUser().getId());
            response.setName(driver.getUser().getName());
            response.setEmail(driver.getUser().getEmail());
            response.setPhone(driver.getUser().getPhone());
            response.setAvatarUrl(driver.getUser().getAvatarUrl());
        }
        response.setLicenseNumber(driver.getLicenseNumber());
        response.setLicenseExpiry(driver.getLicenseExpiry());
        response.setAddress(driver.getAddress());
        response.setDateOfBirth(driver.getDateOfBirth());
        response.setBloodGroup(driver.getBloodGroup());
        response.setJoiningDate(driver.getJoiningDate());
        response.setExperienceYears(driver.getExperienceYears());
        response.setStatus(driver.getStatus());
        if (driver.getAssignedBus() != null) {
            response.setAssignedBus(BusResponse.fromEntity(driver.getAssignedBus()));
        }
        response.setEmergencyContactName(driver.getEmergencyContactName());
        response.setEmergencyContactPhone(driver.getEmergencyContactPhone());
        response.setFcmToken(driver.getFcmToken());
        response.setNotes(driver.getNotes());
        response.setCreatedAt(driver.getCreatedAt());
        response.setUpdatedAt(driver.getUpdatedAt());
        return response;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public String getLicenseNumber() {
        return licenseNumber;
    }

    public void setLicenseNumber(String licenseNumber) {
        this.licenseNumber = licenseNumber;
    }

    public LocalDate getLicenseExpiry() {
        return licenseExpiry;
    }

    public void setLicenseExpiry(LocalDate licenseExpiry) {
        this.licenseExpiry = licenseExpiry;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public String getBloodGroup() {
        return bloodGroup;
    }

    public void setBloodGroup(String bloodGroup) {
        this.bloodGroup = bloodGroup;
    }

    public LocalDate getJoiningDate() {
        return joiningDate;
    }

    public void setJoiningDate(LocalDate joiningDate) {
        this.joiningDate = joiningDate;
    }

    public int getExperienceYears() {
        return experienceYears;
    }

    public void setExperienceYears(int experienceYears) {
        this.experienceYears = experienceYears;
    }

    public DriverStatus getStatus() {
        return status;
    }

    public void setStatus(DriverStatus status) {
        this.status = status;
    }

    public BusResponse getAssignedBus() {
        return assignedBus;
    }

    public void setAssignedBus(BusResponse assignedBus) {
        this.assignedBus = assignedBus;
    }

    public String getEmergencyContactName() {
        return emergencyContactName;
    }

    public void setEmergencyContactName(String emergencyContactName) {
        this.emergencyContactName = emergencyContactName;
    }

    public String getEmergencyContactPhone() {
        return emergencyContactPhone;
    }

    public void setEmergencyContactPhone(String emergencyContactPhone) {
        this.emergencyContactPhone = emergencyContactPhone;
    }

    public String getFcmToken() {
        return fcmToken;
    }

    public void setFcmToken(String fcmToken) {
        this.fcmToken = fcmToken;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
