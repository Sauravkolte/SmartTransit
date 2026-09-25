package com.smarttransit.analytics.dto;

public class SystemDashboardOverviewResponse {

    // Fleet KPIs
    private long totalBuses;
    private long activeBuses;
    private long maintenanceBuses;
    private double fleetUtilizationRate;

    // Network KPIs
    private long activeRoutes;
    private long totalStops;

    // Driver KPIs
    private long totalDrivers;
    private long activeDrivers;
    private long availableDrivers;

    // Today's Trip KPIs
    private long todayScheduledTrips;
    private long todayInProgressTrips;
    private long todayCompletedTrips;
    private long todayCancelledTrips;
    private double onTimePerformanceRate;

    // Safety KPIs
    private long unresolvedEmergencyAlerts;

    // Passenger KPIs
    private long totalPassengers;
    private double passengerSatisfactionScore;
    private long totalFeedbackReviews;

    public SystemDashboardOverviewResponse() {
    }

    public long getTotalBuses() {
        return totalBuses;
    }

    public void setTotalBuses(long totalBuses) {
        this.totalBuses = totalBuses;
    }

    public long getActiveBuses() {
        return activeBuses;
    }

    public void setActiveBuses(long activeBuses) {
        this.activeBuses = activeBuses;
    }

    public long getMaintenanceBuses() {
        return maintenanceBuses;
    }

    public void setMaintenanceBuses(long maintenanceBuses) {
        this.maintenanceBuses = maintenanceBuses;
    }

    public double getFleetUtilizationRate() {
        return fleetUtilizationRate;
    }

    public void setFleetUtilizationRate(double fleetUtilizationRate) {
        this.fleetUtilizationRate = Math.round(fleetUtilizationRate * 100.0) / 100.0;
    }

    public long getActiveRoutes() {
        return activeRoutes;
    }

    public void setActiveRoutes(long activeRoutes) {
        this.activeRoutes = activeRoutes;
    }

    public long getTotalStops() {
        return totalStops;
    }

    public void setTotalStops(long totalStops) {
        this.totalStops = totalStops;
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

    public long getAvailableDrivers() {
        return availableDrivers;
    }

    public void setAvailableDrivers(long availableDrivers) {
        this.availableDrivers = availableDrivers;
    }

    public long getTodayScheduledTrips() {
        return todayScheduledTrips;
    }

    public void setTodayScheduledTrips(long todayScheduledTrips) {
        this.todayScheduledTrips = todayScheduledTrips;
    }

    public long getTodayInProgressTrips() {
        return todayInProgressTrips;
    }

    public void setTodayInProgressTrips(long todayInProgressTrips) {
        this.todayInProgressTrips = todayInProgressTrips;
    }

    public long getTodayCompletedTrips() {
        return todayCompletedTrips;
    }

    public void setTodayCompletedTrips(long todayCompletedTrips) {
        this.todayCompletedTrips = todayCompletedTrips;
    }

    public long getTodayCancelledTrips() {
        return todayCancelledTrips;
    }

    public void setTodayCancelledTrips(long todayCancelledTrips) {
        this.todayCancelledTrips = todayCancelledTrips;
    }

    public double getOnTimePerformanceRate() {
        return onTimePerformanceRate;
    }

    public void setOnTimePerformanceRate(double onTimePerformanceRate) {
        this.onTimePerformanceRate = Math.round(onTimePerformanceRate * 100.0) / 100.0;
    }

    public long getUnresolvedEmergencyAlerts() {
        return unresolvedEmergencyAlerts;
    }

    public void setUnresolvedEmergencyAlerts(long unresolvedEmergencyAlerts) {
        this.unresolvedEmergencyAlerts = unresolvedEmergencyAlerts;
    }

    public long getTotalPassengers() {
        return totalPassengers;
    }

    public void setTotalPassengers(long totalPassengers) {
        this.totalPassengers = totalPassengers;
    }

    public double getPassengerSatisfactionScore() {
        return passengerSatisfactionScore;
    }

    public void setPassengerSatisfactionScore(double passengerSatisfactionScore) {
        this.passengerSatisfactionScore = Math.round(passengerSatisfactionScore * 100.0) / 100.0;
    }

    public long getTotalFeedbackReviews() {
        return totalFeedbackReviews;
    }

    public void setTotalFeedbackReviews(long totalFeedbackReviews) {
        this.totalFeedbackReviews = totalFeedbackReviews;
    }
}
