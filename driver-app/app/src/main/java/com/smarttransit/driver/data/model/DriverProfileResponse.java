package com.smarttransit.driver.data.model;

import com.google.gson.annotations.SerializedName;

public class DriverProfileResponse {

    @SerializedName("id")
    private Long id;

    @SerializedName("userId")
    private Long userId;

    @SerializedName("licenseNumber")
    private String licenseNumber;

    @SerializedName("status")
    private String status; // ACTIVE, ON_LEAVE, SUSPENDED, TERMINATED

    @SerializedName("assignedBusId")
    private Long assignedBusId;

    @SerializedName("assignedBusRegistration")
    private String assignedBusRegistration;

    @SerializedName("assignedRouteId")
    private Long assignedRouteId;

    @SerializedName("assignedRouteNumber")
    private String assignedRouteNumber;

    @SerializedName("totalTripsCompleted")
    private Integer totalTripsCompleted;

    @SerializedName("rating")
    private Double rating;

    public DriverProfileResponse() {}

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getLicenseNumber() {
        return licenseNumber;
    }

    public void setLicenseNumber(String licenseNumber) {
        this.licenseNumber = licenseNumber;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getAssignedBusId() {
        return assignedBusId;
    }

    public void setAssignedBusId(Long assignedBusId) {
        this.assignedBusId = assignedBusId;
    }

    public String getAssignedBusRegistration() {
        return assignedBusRegistration;
    }

    public void setAssignedBusRegistration(String assignedBusRegistration) {
        this.assignedBusRegistration = assignedBusRegistration;
    }

    public Long getAssignedRouteId() {
        return assignedRouteId;
    }

    public void setAssignedRouteId(Long assignedRouteId) {
        this.assignedRouteId = assignedRouteId;
    }

    public String getAssignedRouteNumber() {
        return assignedRouteNumber;
    }

    public void setAssignedRouteNumber(String assignedRouteNumber) {
        this.assignedRouteNumber = assignedRouteNumber;
    }

    public Integer getTotalTripsCompleted() {
        return totalTripsCompleted;
    }

    public void setTotalTripsCompleted(Integer totalTripsCompleted) {
        this.totalTripsCompleted = totalTripsCompleted;
    }

    public Double getRating() {
        return rating;
    }

    public void setRating(Double rating) {
        this.rating = rating;
    }
}
