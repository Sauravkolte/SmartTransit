package com.smarttransit.repository;

import com.smarttransit.entity.Feedback;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, UUID> {

    List<Feedback> findByPassengerIdOrderByCreatedAtDesc(UUID passengerId);

    List<Feedback> findByTripIdOrderByCreatedAtDesc(UUID tripId);

    List<Feedback> findByBusIdOrderByCreatedAtDesc(UUID busId);

    List<Feedback> findByDriverIdOrderByCreatedAtDesc(UUID driverId);

    Page<Feedback> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Query("SELECT AVG(f.rating) FROM Feedback f WHERE f.bus.id = :busId")
    Double getAverageRatingForBus(@Param("busId") UUID busId);

    @Query("SELECT AVG(f.rating) FROM Feedback f WHERE f.driver.id = :driverId")
    Double getAverageRatingForDriver(@Param("driverId") UUID driverId);

    @Query("SELECT AVG(f.rating) FROM Feedback f WHERE f.trip.id = :tripId")
    Double getAverageRatingForTrip(@Param("tripId") UUID tripId);

    @Query("SELECT COUNT(f) FROM Feedback f WHERE f.bus.id = :busId")
    long countByBusId(@Param("busId") UUID busId);

    @Query("SELECT COUNT(f) FROM Feedback f WHERE f.driver.id = :driverId")
    long countByDriverId(@Param("driverId") UUID driverId);

    @Query("SELECT AVG(f.rating) FROM Feedback f")
    Double getOverallAverageRating();

    @Query("SELECT f.rating, COUNT(f) FROM Feedback f GROUP BY f.rating ORDER BY f.rating DESC")
    List<Object[]> getRatingDistribution();
}
