package com.smarttransit.bus.dto;

import com.smarttransit.entity.Bus;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import com.smarttransit.entity.FuelType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public class BusResponse {

    private UUID id;
    private String registrationNumber;
    private String busNumber;
    private BusType busType;
    private int capacity;
    private String manufacturer;
    private String model;
    private Integer manufacturingYear;
    private FuelType fuelType;
    private BusStatus status;
    private BigDecimal currentLatitude;
    private BigDecimal currentLongitude;
    private BigDecimal currentSpeed;
    private BigDecimal currentBearing;
    private LocalDateTime lastLocationUpdate;
    private String insuranceNumber;
    private LocalDate insuranceExpiry;
    private LocalDate fitnessCertificateExpiry;
    private String imageUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public BusResponse() {
    }

    public static BusResponse fromEntity(Bus bus) {
        BusResponse response = new BusResponse();
        response.setId(bus.getId());
        response.setRegistrationNumber(bus.getRegistrationNumber());
        response.setBusNumber(bus.getBusNumber());
        response.setBusType(bus.getBusType());
        response.setCapacity(bus.getCapacity());
        response.setManufacturer(bus.getManufacturer());
        response.setModel(bus.getModel());
        response.setManufacturingYear(bus.getManufacturingYear());
        response.setFuelType(bus.getFuelType());
        response.setStatus(bus.getStatus());
        response.setCurrentLatitude(bus.getCurrentLatitude());
        response.setCurrentLongitude(bus.getCurrentLongitude());
        response.setCurrentSpeed(bus.getCurrentSpeed());
        response.setCurrentBearing(bus.getCurrentBearing());
        response.setLastLocationUpdate(bus.getLastLocationUpdate());
        response.setInsuranceNumber(bus.getInsuranceNumber());
        response.setInsuranceExpiry(bus.getInsuranceExpiry());
        response.setFitnessCertificateExpiry(bus.getFitnessCertificateExpiry());
        response.setImageUrl(bus.getImageUrl());
        response.setCreatedAt(bus.getCreatedAt());
        response.setUpdatedAt(bus.getUpdatedAt());
        return response;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getRegistrationNumber() {
        return registrationNumber;
    }

    public void setRegistrationNumber(String registrationNumber) {
        this.registrationNumber = registrationNumber;
    }

    public String getBusNumber() {
        return busNumber;
    }

    public void setBusNumber(String busNumber) {
        this.busNumber = busNumber;
    }

    public BusType getBusType() {
        return busType;
    }

    public void setBusType(BusType busType) {
        this.busType = busType;
    }

    public int getCapacity() {
        return capacity;
    }

    public void setCapacity(int capacity) {
        this.capacity = capacity;
    }

    public String getManufacturer() {
        return manufacturer;
    }

    public void setManufacturer(String manufacturer) {
        this.manufacturer = manufacturer;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public Integer getManufacturingYear() {
        return manufacturingYear;
    }

    public void setManufacturingYear(Integer manufacturingYear) {
        this.manufacturingYear = manufacturingYear;
    }

    public FuelType getFuelType() {
        return fuelType;
    }

    public void setFuelType(FuelType fuelType) {
        this.fuelType = fuelType;
    }

    public BusStatus getStatus() {
        return status;
    }

    public void setStatus(BusStatus status) {
        this.status = status;
    }

    public BigDecimal getCurrentLatitude() {
        return currentLatitude;
    }

    public void setCurrentLatitude(BigDecimal currentLatitude) {
        this.currentLatitude = currentLatitude;
    }

    public BigDecimal getCurrentLongitude() {
        return currentLongitude;
    }

    public void setCurrentLongitude(BigDecimal currentLongitude) {
        this.currentLongitude = currentLongitude;
    }

    public BigDecimal getCurrentSpeed() {
        return currentSpeed;
    }

    public void setCurrentSpeed(BigDecimal currentSpeed) {
        this.currentSpeed = currentSpeed;
    }

    public BigDecimal getCurrentBearing() {
        return currentBearing;
    }

    public void setCurrentBearing(BigDecimal currentBearing) {
        this.currentBearing = currentBearing;
    }

    public LocalDateTime getLastLocationUpdate() {
        return lastLocationUpdate;
    }

    public void setLastLocationUpdate(LocalDateTime lastLocationUpdate) {
        this.lastLocationUpdate = lastLocationUpdate;
    }

    public String getInsuranceNumber() {
        return insuranceNumber;
    }

    public void setInsuranceNumber(String insuranceNumber) {
        this.insuranceNumber = insuranceNumber;
    }

    public LocalDate getInsuranceExpiry() {
        return insuranceExpiry;
    }

    public void setInsuranceExpiry(LocalDate insuranceExpiry) {
        this.insuranceExpiry = insuranceExpiry;
    }

    public LocalDate getFitnessCertificateExpiry() {
        return fitnessCertificateExpiry;
    }

    public void setFitnessCertificateExpiry(LocalDate fitnessCertificateExpiry) {
        this.fitnessCertificateExpiry = fitnessCertificateExpiry;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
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
