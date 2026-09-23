package com.smarttransit.communication.dto;

import java.util.UUID;

public class RatingSummaryResponse {

    private String targetType;
    private UUID targetId;
    private double averageRating;
    private long totalRatings;

    public RatingSummaryResponse() {
    }

    public RatingSummaryResponse(String targetType, UUID targetId, double averageRating, long totalRatings) {
        this.targetType = targetType;
        this.targetId = targetId;
        this.averageRating = Math.round(averageRating * 100.0) / 100.0;
        this.totalRatings = totalRatings;
    }

    public String getTargetType() {
        return targetType;
    }

    public void setTargetType(String targetType) {
        this.targetType = targetType;
    }

    public UUID getTargetId() {
        return targetId;
    }

    public void setTargetId(UUID targetId) {
        this.targetId = targetId;
    }

    public double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(double averageRating) {
        this.averageRating = averageRating;
    }

    public long getTotalRatings() {
        return totalRatings;
    }

    public void setTotalRatings(long totalRatings) {
        this.totalRatings = totalRatings;
    }
}
