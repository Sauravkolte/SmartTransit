package com.smarttransit.communication.service;

import com.smarttransit.communication.dto.CreateFeedbackRequest;
import com.smarttransit.communication.dto.FeedbackResponse;
import com.smarttransit.communication.dto.RatingSummaryResponse;
import com.smarttransit.entity.*;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final UserRepository userRepository;
    private final TripRepository tripRepository;
    private final BusRepository busRepository;
    private final DriverRepository driverRepository;

    public FeedbackService(FeedbackRepository feedbackRepository,
                           UserRepository userRepository,
                           TripRepository tripRepository,
                           BusRepository busRepository,
                           DriverRepository driverRepository) {
        this.feedbackRepository = feedbackRepository;
        this.userRepository = userRepository;
        this.tripRepository = tripRepository;
        this.busRepository = busRepository;
        this.driverRepository = driverRepository;
    }

    public FeedbackResponse createFeedback(UUID passengerId, CreateFeedbackRequest request) {
        User passenger = userRepository.findById(passengerId)
                .orElseThrow(() -> new ResourceNotFoundException("Passenger not found with id: " + passengerId));

        if (request.getRating() < 1 || request.getRating() > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5");
        }

        Feedback feedback = new Feedback();
        feedback.setPassenger(passenger);
        feedback.setRating(request.getRating());
        feedback.setComment(request.getComment());
        feedback.setCreatedAt(LocalDateTime.now());

        Trip trip = null;
        if (request.getTripId() != null) {
            trip = tripRepository.findById(request.getTripId())
                    .orElseThrow(() -> new ResourceNotFoundException("Trip not found with id: " + request.getTripId()));
            feedback.setTrip(trip);
        }

        Bus bus = null;
        if (request.getBusId() != null) {
            bus = busRepository.findById(request.getBusId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bus not found with id: " + request.getBusId()));
        } else if (trip != null && trip.getBus() != null) {
            bus = trip.getBus();
        }
        feedback.setBus(bus);

        Driver driver = null;
        if (request.getDriverId() != null) {
            driver = driverRepository.findById(request.getDriverId())
                    .orElseThrow(() -> new ResourceNotFoundException("Driver not found with id: " + request.getDriverId()));
        } else if (trip != null && trip.getDriver() != null) {
            driver = trip.getDriver();
        }
        feedback.setDriver(driver);

        Feedback saved = feedbackRepository.save(feedback);
        return FeedbackResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponse> getFeedbackByPassenger(UUID passengerId) {
        return feedbackRepository.findByPassengerIdOrderByCreatedAtDesc(passengerId)
                .stream()
                .map(FeedbackResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponse> getFeedbackForTrip(UUID tripId) {
        return feedbackRepository.findByTripIdOrderByCreatedAtDesc(tripId)
                .stream()
                .map(FeedbackResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponse> getFeedbackForBus(UUID busId) {
        return feedbackRepository.findByBusIdOrderByCreatedAtDesc(busId)
                .stream()
                .map(FeedbackResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponse> getFeedbackForDriver(UUID driverId) {
        return feedbackRepository.findByDriverIdOrderByCreatedAtDesc(driverId)
                .stream()
                .map(FeedbackResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<FeedbackResponse> getAllFeedback(Pageable pageable) {
        return feedbackRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(FeedbackResponse::from);
    }

    @Transactional(readOnly = true)
    public RatingSummaryResponse getBusRatingSummary(UUID busId) {
        Double avg = feedbackRepository.getAverageRatingForBus(busId);
        long count = feedbackRepository.countByBusId(busId);
        return new RatingSummaryResponse("BUS", busId, avg != null ? avg : 0.0, count);
    }

    @Transactional(readOnly = true)
    public RatingSummaryResponse getDriverRatingSummary(UUID driverId) {
        Double avg = feedbackRepository.getAverageRatingForDriver(driverId);
        long count = feedbackRepository.countByDriverId(driverId);
        return new RatingSummaryResponse("DRIVER", driverId, avg != null ? avg : 0.0, count);
    }

    @Transactional(readOnly = true)
    public RatingSummaryResponse getTripRatingSummary(UUID tripId) {
        Double avg = feedbackRepository.getAverageRatingForTrip(tripId);
        List<Feedback> list = feedbackRepository.findByTripIdOrderByCreatedAtDesc(tripId);
        return new RatingSummaryResponse("TRIP", tripId, avg != null ? avg : 0.0, list.size());
    }
}
