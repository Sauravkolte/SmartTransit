package com.smarttransit.repository;

import com.smarttransit.entity.Bus;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BusRepository extends JpaRepository<Bus, UUID> {

    Optional<Bus> findByIdAndDeletedFalse(UUID id);

    Optional<Bus> findByRegistrationNumberAndDeletedFalse(String registrationNumber);

    Optional<Bus> findByBusNumberAndDeletedFalse(String busNumber);

    boolean existsByRegistrationNumberAndDeletedFalse(String registrationNumber);

    boolean existsByBusNumberAndDeletedFalse(String busNumber);

    Page<Bus> findByDeletedFalse(Pageable pageable);

    Page<Bus> findByStatusAndDeletedFalse(BusStatus status, Pageable pageable);

    Page<Bus> findByBusTypeAndDeletedFalse(BusType busType, Pageable pageable);

    List<Bus> findByStatusAndDeletedFalse(BusStatus status);

    @Query("SELECT b FROM Bus b WHERE b.deleted = false AND " +
            "(LOWER(b.busNumber) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(b.registrationNumber) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(b.model) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(b.manufacturer) LIKE LOWER(CONCAT('%', :query, '%')))")
    Page<Bus> searchBuses(@Param("query") String query, Pageable pageable);

    long countByDeletedFalse();

    long countByStatusAndDeletedFalse(BusStatus status);

    long countByBusTypeAndDeletedFalse(BusType busType);

    long countByFuelTypeAndDeletedFalse(com.smarttransit.entity.FuelType fuelType);
}
