package com.smarttransit.repository;

import com.smarttransit.entity.Driver;
import com.smarttransit.entity.DriverStatus;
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
public interface DriverRepository extends JpaRepository<Driver, UUID> {

    Optional<Driver> findByIdAndDeletedFalse(UUID id);

    Optional<Driver> findByUserIdAndDeletedFalse(UUID userId);

    Optional<Driver> findByLicenseNumberAndDeletedFalse(String licenseNumber);

    boolean existsByLicenseNumberAndDeletedFalse(String licenseNumber);

    boolean existsByUserIdAndDeletedFalse(UUID userId);

    Page<Driver> findByDeletedFalse(Pageable pageable);

    Page<Driver> findByStatusAndDeletedFalse(DriverStatus status, Pageable pageable);

    List<Driver> findByStatusAndDeletedFalse(DriverStatus status);

    @Query("SELECT d FROM Driver d JOIN d.user u WHERE d.deleted = false AND " +
            "(LOWER(u.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "u.phone LIKE CONCAT('%', :query, '%') OR " +
            "LOWER(d.licenseNumber) LIKE LOWER(CONCAT('%', :query, '%')))")
    Page<Driver> searchDrivers(@Param("query") String query, Pageable pageable);

    long countByDeletedFalse();

    long countByStatusAndDeletedFalse(DriverStatus status);
}
