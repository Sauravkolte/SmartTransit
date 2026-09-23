package com.smarttransit.analytics.dto;

import java.util.HashMap;
import java.util.Map;

public class FleetAnalyticsResponse {

    private long totalBuses;
    private long activeBuses;
    private long inactiveBuses;
    private long maintenanceBuses;
    private long decommissionedBuses;
    private double fleetUtilizationRate;
    private Map<String, Long> busTypeDistribution = new HashMap<>();
    private Map<String, Long> fuelTypeDistribution = new HashMap<>();

    public FleetAnalyticsResponse() {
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

    public long getInactiveBuses() {
        return inactiveBuses;
    }

    public void setInactiveBuses(long inactiveBuses) {
        this.inactiveBuses = inactiveBuses;
    }

    public long getMaintenanceBuses() {
        return maintenanceBuses;
    }

    public void setMaintenanceBuses(long maintenanceBuses) {
        this.maintenanceBuses = maintenanceBuses;
    }

    public long getDecommissionedBuses() {
        return decommissionedBuses;
    }

    public void setDecommissionedBuses(long decommissionedBuses) {
        this.decommissionedBuses = decommissionedBuses;
    }

    public double getFleetUtilizationRate() {
        return fleetUtilizationRate;
    }

    public void setFleetUtilizationRate(double fleetUtilizationRate) {
        this.fleetUtilizationRate = Math.round(fleetUtilizationRate * 100.0) / 100.0;
    }

    public Map<String, Long> getBusTypeDistribution() {
        return busTypeDistribution;
    }

    public void setBusTypeDistribution(Map<String, Long> busTypeDistribution) {
        this.busTypeDistribution = busTypeDistribution != null ? busTypeDistribution : new HashMap<>();
    }

    public Map<String, Long> getFuelTypeDistribution() {
        return fuelTypeDistribution;
    }

    public void setFuelTypeDistribution(Map<String, Long> fuelTypeDistribution) {
        this.fuelTypeDistribution = fuelTypeDistribution != null ? fuelTypeDistribution : new HashMap<>();
    }
}
