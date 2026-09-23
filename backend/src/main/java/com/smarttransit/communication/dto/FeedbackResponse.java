package com.smarttransit.communication.dto;

import com.smarttransit.entity.Feedback;

import java.time.LocalDateTime;
import java.util.UUID;

public class FeedbackResponse {

    private UUID id;
    private UUID tripId;
    private UUID passengerId;
    private String passengerName;
    private UUID busId;
    private String busRegistrationNumber;
    private UUID driverId;
    private String driverName;
    private int rating;
    private String comment;
    private LocalDateTime createdAt;

    public FeedbackResponse() {
    }

    public static FeedbackResponse from(Feedback feedback) {
        if (feedback == null) return null;
        FeedbackResponse response = new FeedbackResponse();
        response.setId(feedback.getId());
        if (feedback.getTrip() != null) {
            response.setTripId(feedback.getTrip().getId());
        }
        if (feedback.getPassenger() != null) {
            response.setPassengerId(feedback.getPassenger().getId());
            response.setPassengerName(feedback.getPassenger().getName());
        }
        if (feedback.getBus() != null) {
            response.setBusId(feedback.getBus().getId());
            response.setBusRegistrationNumber(feedback.getBus().getRegistrationNumber());
        }
        if (feedback.getDriver() != null) {
            response.setDriverId(feedback.getDriver().getId());
            if (feedback.getDriver().getUser() != null) {
                response.setDriverName(feedback.getDriver().getUser().getName());
            }
        }
        response.setRating(feedback.getRating());
        response.setComment(feedback.getComment());
        response.setCreatedAt(feedback.getCreatedAt());
        return response;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getTripId() {
        return tripId;
    }

    public void setTripId(UUID tripId) {
        this.tripId = tripId;
    }

    public UUID getPassengerId() {
        return passengerId;
    }

    public void setPassengerId(UUID passengerId) {
        this.passengerId = passengerId;
    }

    public String getPassengerName() {
        return passengerName;
    }

    public void setPassengerName(String passengerName) {
        this.passengerName = passengerName;
    }

    public UUID getBusId() {
        return busId;
    }

    public void setBusId(UUID busId) {
        this.busId = busId;
    }

    public String getBusRegistrationNumber() {
        return busRegistrationNumber;
    }

    public void setBusRegistrationNumber(String busRegistrationNumber) {
        this.busRegistrationNumber = busRegistrationNumber;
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

    public int getRating() {
        return rating;
    }

    public void setRating(int rating) {
        this.rating = rating;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
