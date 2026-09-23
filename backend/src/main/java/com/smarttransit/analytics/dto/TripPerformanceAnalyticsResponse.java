package com.smarttransit.analytics.dto;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class TripPerformanceAnalyticsResponse {

    private long totalTrips;
    private long completedTrips;
    private long scheduledTrips;
    private long inProgressTrips;
    private long cancelledTrips;
    private long onTimeTrips;
    private long delayedTrips;
    private double onTimePerformanceRate;
    private double averageDelayMinutes;
    private List<RoutePerformanceSummary> routePerformance = new ArrayList<>();

    public TripPerformanceAnalyticsResponse() {
    }

    public static class RoutePerformanceSummary {
        private UUID routeId;
        private String routeNumber;
        private String routeName;
        private long tripCount;
        private double onTimeRate;

        public RoutePerformanceSummary() {
        }

        public RoutePerformanceSummary(UUID routeId, String routeNumber, String routeName, long tripCount, double onTimeRate) {
            this.routeId = routeId;
            this.routeNumber = routeNumber;
            this.routeName = routeName;
            this.tripCount = tripCount;
            this.onTimeRate = Math.round(onTimeRate * 100.0) / 100.0;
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

        public long getTripCount() {
            return tripCount;
        }

        public void setTripCount(long tripCount) {
            this.tripCount = tripCount;
        }

        public double getOnTimeRate() {
            return onTimeRate;
        }

        public void setOnTimeRate(double onTimeRate) {
            this.onTimeRate = onTimeRate;
        }
    }

    public long getTotalTrips() {
        return totalTrips;
    }

    public void setTotalTrips(long totalTrips) {
        this.totalTrips = totalTrips;
    }

    public long getCompletedTrips() {
        return completedTrips;
    }

    public void setCompletedTrips(long completedTrips) {
        this.completedTrips = completedTrips;
    }

    public long getScheduledTrips() {
        return scheduledTrips;
    }

    public void setScheduledTrips(long scheduledTrips) {
        this.scheduledTrips = scheduledTrips;
    }

    public long getInProgressTrips() {
        return inProgressTrips;
    }

    public void setInProgressTrips(long inProgressTrips) {
        this.inProgressTrips = inProgressTrips;
    }

    public long getCancelledTrips() {
        return cancelledTrips;
    }

    public void setCancelledTrips(long cancelledTrips) {
        this.cancelledTrips = cancelledTrips;
    }

    public long getOnTimeTrips() {
        return onTimeTrips;
    }

    public void setOnTimeTrips(long onTimeTrips) {
        this.onTimeTrips = onTimeTrips;
    }

    public long getDelayedTrips() {
        return delayedTrips;
    }

    public void setDelayedTrips(long delayedTrips) {
        this.delayedTrips = delayedTrips;
    }

    public double getOnTimePerformanceRate() {
        return onTimePerformanceRate;
    }

    public void setOnTimePerformanceRate(double onTimePerformanceRate) {
        this.onTimePerformanceRate = Math.round(onTimePerformanceRate * 100.0) / 100.0;
    }

    public double getAverageDelayMinutes() {
        return averageDelayMinutes;
    }

    public void setAverageDelayMinutes(double averageDelayMinutes) {
        this.averageDelayMinutes = Math.round(averageDelayMinutes * 100.0) / 100.0;
    }

    public List<RoutePerformanceSummary> getRoutePerformance() {
        return routePerformance;
    }

    public void setRoutePerformance(List<RoutePerformanceSummary> routePerformance) {
        this.routePerformance = routePerformance != null ? routePerformance : new ArrayList<>();
    }
}
