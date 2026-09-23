package com.smarttransit.analytics.dto;

import java.util.HashMap;
import java.util.Map;

public class DriverSafetyAnalyticsResponse {

    private long totalDrivers;
    private long activeDrivers;
    private long offDutyDrivers;
    private long suspendedDrivers;
    private long totalEmergencyAlerts;
    private long unresolvedEmergencyAlerts;
    private long resolvedEmergencyAlerts;
    private Map<String, Long> alertsBySeverity = new HashMap<>();
    private Map<String, Long> alertsByType = new HashMap<>();
    private double averageDriverRating;

    public DriverSafetyAnalyticsResponse() {
    }

    public long getTotalDrivers() {
        return totalDrivers;
    }

    public void setTotalDrivers(long totalDrivers) {
        this.totalDrivers = totalDrivers;
    }

    public long getActiveDrivers() {
        return activeDrivers;
    }

    public void setActiveDrivers(long activeDrivers) {
        this.activeDrivers = activeDrivers;
    }

    public long getOffDutyDrivers() {
        return offDutyDrivers;
    }

    public void setOffDutyDrivers(long offDutyDrivers) {
        this.offDutyDrivers = offDutyDrivers;
    }

    public long getSuspendedDrivers() {
        return suspendedDrivers;
    }

    public void setSuspendedDrivers(long suspendedDrivers) {
        this.suspendedDrivers = suspendedDrivers;
    }

    public long getTotalEmergencyAlerts() {
        return totalEmergencyAlerts;
    }

    public void setTotalEmergencyAlerts(long totalEmergencyAlerts) {
        this.totalEmergencyAlerts = totalEmergencyAlerts;
    }

    public long getUnresolvedEmergencyAlerts() {
        return unresolvedEmergencyAlerts;
    }

    public void setUnresolvedEmergencyAlerts(long unresolvedEmergencyAlerts) {
        this.unresolvedEmergencyAlerts = unresolvedEmergencyAlerts;
    }

    public long getResolvedEmergencyAlerts() {
        return resolvedEmergencyAlerts;
    }

    public void setResolvedEmergencyAlerts(long resolvedEmergencyAlerts) {
        this.resolvedEmergencyAlerts = resolvedEmergencyAlerts;
    }

    public Map<String, Long> getAlertsBySeverity() {
        return alertsBySeverity;
    }

    public void setAlertsBySeverity(Map<String, Long> alertsBySeverity) {
        this.alertsBySeverity = alertsBySeverity != null ? alertsBySeverity : new HashMap<>();
    }

    public Map<String, Long> getAlertsByType() {
        return alertsByType;
    }

    public void setAlertsByType(Map<String, Long> alertsByType) {
        this.alertsByType = alertsByType != null ? alertsByType : new HashMap<>();
    }

    public double getAverageDriverRating() {
        return averageDriverRating;
    }

    public void setAverageDriverRating(double averageDriverRating) {
        this.averageDriverRating = Math.round(averageDriverRating * 100.0) / 100.0;
    }
}
