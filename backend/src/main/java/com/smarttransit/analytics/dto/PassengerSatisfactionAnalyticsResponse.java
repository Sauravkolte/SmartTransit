package com.smarttransit.analytics.dto;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class PassengerSatisfactionAnalyticsResponse {

    private long totalPassengers;
    private double overallAverageRating;
    private long totalFeedbackReviews;
    private Map<Integer, Long> ratingDistribution = new HashMap<>();
    private List<FavoriteItemSummary> topFavorites = new ArrayList<>();

    public PassengerSatisfactionAnalyticsResponse() {
    }

    public static class FavoriteItemSummary {
        private String entityType;
        private UUID entityId;
        private long bookmarkCount;

        public FavoriteItemSummary() {
        }

        public FavoriteItemSummary(String entityType, UUID entityId, long bookmarkCount) {
            this.entityType = entityType;
            this.entityId = entityId;
            this.bookmarkCount = bookmarkCount;
        }

        public String getEntityType() {
            return entityType;
        }

        public void setEntityType(String entityType) {
            this.entityType = entityType;
        }

        public UUID getEntityId() {
            return entityId;
        }

        public void setEntityId(UUID entityId) {
            this.entityId = entityId;
        }

        public long getBookmarkCount() {
            return bookmarkCount;
        }

        public void setBookmarkCount(long bookmarkCount) {
            this.bookmarkCount = bookmarkCount;
        }
    }

    public long getTotalPassengers() {
        return totalPassengers;
    }

    public void setTotalPassengers(long totalPassengers) {
        this.totalPassengers = totalPassengers;
    }

    public double getOverallAverageRating() {
        return overallAverageRating;
    }

    public void setOverallAverageRating(double overallAverageRating) {
        this.overallAverageRating = Math.round(overallAverageRating * 100.0) / 100.0;
    }

    public long getTotalFeedbackReviews() {
        return totalFeedbackReviews;
    }

    public void setTotalFeedbackReviews(long totalFeedbackReviews) {
        this.totalFeedbackReviews = totalFeedbackReviews;
    }

    public Map<Integer, Long> getRatingDistribution() {
        return ratingDistribution;
    }

    public void setRatingDistribution(Map<Integer, Long> ratingDistribution) {
        this.ratingDistribution = ratingDistribution != null ? ratingDistribution : new HashMap<>();
    }

    public List<FavoriteItemSummary> getTopFavorites() {
        return topFavorites;
    }

    public void setTopFavorites(List<FavoriteItemSummary> topFavorites) {
        this.topFavorites = topFavorites != null ? topFavorites : new ArrayList<>();
    }
}
