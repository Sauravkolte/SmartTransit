package com.smarttransit.trip.dto;

import com.smarttransit.entity.AssignmentStatus;
import com.smarttransit.entity.BusAssignment;
import com.smarttransit.entity.DriverAssignment;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public class AssignmentResponse {

    private UUID id;
    private String type; // "DRIVER" or "BUS"
    private UUID driverId;
    private String driverName;
    private UUID busId;
    private String busNumber;
    private UUID routeId;
    private String routeNumber;
    private String routeName;
    private LocalDate startDate;
    private LocalDate endDate;
    private AssignmentStatus status;
    private String notes;
    private LocalDateTime createdAt;

    public AssignmentResponse() {
    }

    public static AssignmentResponse fromDriverAssignment(DriverAssignment da) {
        AssignmentResponse res = new AssignmentResponse();
        res.setId(da.getId());
        res.setType("DRIVER");
        if (da.getDriver() != null) {
            res.setDriverId(da.getDriver().getId());
            if (da.getDriver().getUser() != null) {
                res.setDriverName(da.getDriver().getUser().getName());
            }
        }
        if (da.getBus() != null) {
            res.setBusId(da.getBus().getId());
            res.setBusNumber(da.getBus().getBusNumber());
        }
        if (da.getRoute() != null) {
            res.setRouteId(da.getRoute().getId());
            res.setRouteNumber(da.getRoute().getRouteNumber());
            res.setRouteName(da.getRoute().getRouteName());
        }
        res.setStartDate(da.getStartDate());
        res.setEndDate(da.getEndDate());
        res.setStatus(da.getStatus());
        res.setNotes(da.getNotes());
        res.setCreatedAt(da.getCreatedAt());
        return res;
    }

    public static AssignmentResponse fromBusAssignment(BusAssignment ba) {
        AssignmentResponse res = new AssignmentResponse();
        res.setId(ba.getId());
        res.setType("BUS");
        if (ba.getBus() != null) {
            res.setBusId(ba.getBus().getId());
            res.setBusNumber(ba.getBus().getBusNumber());
        }
        if (ba.getRoute() != null) {
            res.setRouteId(ba.getRoute().getId());
            res.setRouteNumber(ba.getRoute().getRouteNumber());
            res.setRouteName(ba.getRoute().getRouteName());
        }
        res.setStartDate(ba.getStartDate());
        res.setEndDate(ba.getEndDate());
        res.setStatus(ba.getStatus());
        res.setCreatedAt(ba.getCreatedAt());
        return res;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public UUID getDriverId() {
        return driverId;
    }

    public void setDriverId(UUID driverId) {
        this.driverId = driverId;
    }

    public String getDriverName() {
        return driverName;
    }

    public void setDriverName(String driverName) {
        this.driverName = driverName;
    }

    public UUID getBusId() {
        return busId;
    }

    public void setBusId(UUID busId) {
        this.busId = busId;
    }

    public String getBusNumber() {
        return busNumber;
    }

    public void setBusNumber(String busNumber) {
        this.busNumber = busNumber;
    }

    public UUID getRouteId() {
        return routeId;
    }

    public void setRouteId(UUID routeId) {
        this.routeId = routeId;
    }

    public String getRouteNumber() {
        return routeNumber;
    }

    public void setRouteNumber(String routeNumber) {
        this.routeNumber = routeNumber;
    }

    public String getRouteName() {
        return routeName;
    }

    public void setRouteName(String routeName) {
        this.routeName = routeName;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public AssignmentStatus getStatus() {
        return status;
    }

    public void setStatus(AssignmentStatus status) {
        this.status = status;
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
}
