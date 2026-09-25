package com.smarttransit.driver.service;

import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.driver.dto.CreateDriverRequest;
import com.smarttransit.driver.dto.DriverResponse;
import com.smarttransit.driver.dto.UpdateDriverRequest;
import com.smarttransit.entity.*;
import com.smarttransit.exception.BadRequestException;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.BusRepository;
import com.smarttransit.repository.DriverRepository;
import com.smarttransit.repository.RoleRepository;
import com.smarttransit.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.UUID;

@Service
public class DriverService {

    private final DriverRepository driverRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final BusRepository busRepository;
    private final PasswordEncoder passwordEncoder;

    public DriverService(DriverRepository driverRepository,
                         UserRepository userRepository,
                         RoleRepository roleRepository,
                         BusRepository busRepository,
                         PasswordEncoder passwordEncoder) {
        this.driverRepository = driverRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.busRepository = busRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public PagedResponse<DriverResponse> getAllDrivers(Pageable pageable) {
        Page<Driver> page = driverRepository.findByDeletedFalse(pageable);
        return PagedResponse.of(page.map(DriverResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<DriverResponse> getDriversByStatus(DriverStatus status, Pageable pageable) {
        Page<Driver> page = driverRepository.findByStatusAndDeletedFalse(status, pageable);
        return PagedResponse.of(page.map(DriverResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<DriverResponse> searchDrivers(String query, Pageable pageable) {
        Page<Driver> page = driverRepository.searchDrivers(query, pageable);
        return PagedResponse.of(page.map(DriverResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public DriverResponse getDriverById(UUID id) {
        Driver driver = findActiveDriver(id);
        return DriverResponse.fromEntity(driver);
    }

    @Transactional(readOnly = true)
    public DriverResponse getDriverByUserId(UUID userId) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "userId", userId));
        return DriverResponse.fromEntity(driver);
    }

    @Transactional
    public DriverResponse createDriver(CreateDriverRequest request) {
        if (userRepository.existsByEmailAndDeletedFalse(request.getEmail())) {
            throw new BadRequestException("Email is already registered: " + request.getEmail());
        }

        if (request.getPhone() != null && !request.getPhone().isBlank()
                && userRepository.existsByPhoneAndDeletedFalse(request.getPhone())) {
            throw new BadRequestException("Phone number is already registered: " + request.getPhone());
        }

        if (driverRepository.existsByLicenseNumberAndDeletedFalse(request.getLicenseNumber())) {
            throw new BadRequestException("License number is already in use: " + request.getLicenseNumber());
        }

        Role driverRole = roleRepository.findByName(RoleName.ROLE_DRIVER)
                .orElseThrow(() -> new ResourceNotFoundException("Role", "name", RoleName.ROLE_DRIVER));

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setPhone((request.getPhone() != null && !request.getPhone().isBlank()) ? request.getPhone().trim() : null);
        user.setStatus(UserStatus.ACTIVE);
        user.setEmailVerified(true);
        user.setRoles(Collections.singleton(driverRole));

        User savedUser = userRepository.save(user);

        Bus bus = null;
        if (request.getAssignedBusId() != null) {
            bus = busRepository.findByIdAndDeletedFalse(request.getAssignedBusId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bus", "id", request.getAssignedBusId()));
        }

        Driver driver = new Driver();
        driver.setUser(savedUser);
        driver.setLicenseNumber(request.getLicenseNumber());
        driver.setLicenseExpiry(request.getLicenseExpiry());
        driver.setAddress(request.getAddress());
        driver.setDateOfBirth(request.getDateOfBirth());
        driver.setBloodGroup(request.getBloodGroup());
        driver.setJoiningDate(request.getJoiningDate() != null ? request.getJoiningDate() : LocalDate.now());
        driver.setExperienceYears(request.getExperienceYears() != null ? request.getExperienceYears() : 0);
        driver.setStatus(request.getStatus() != null ? request.getStatus() : DriverStatus.AVAILABLE);
        driver.setAssignedBus(bus);
        driver.setEmergencyContactName(request.getEmergencyContactName());
        driver.setEmergencyContactPhone(request.getEmergencyContactPhone());
        driver.setNotes(request.getNotes());

        Driver savedDriver = driverRepository.save(driver);
        return DriverResponse.fromEntity(savedDriver);
    }

    @Transactional
    public DriverResponse updateDriver(UUID id, UpdateDriverRequest request) {
        Driver driver = findActiveDriver(id);

        if (request.getLicenseNumber() != null && !request.getLicenseNumber().isBlank()
                && !request.getLicenseNumber().equals(driver.getLicenseNumber())) {
            if (driverRepository.existsByLicenseNumberAndDeletedFalse(request.getLicenseNumber())) {
                throw new BadRequestException("License number is already in use: " + request.getLicenseNumber());
            }
            driver.setLicenseNumber(request.getLicenseNumber());
        }

        User user = driver.getUser();
        if (user != null) {
            if (request.getName() != null && !request.getName().isBlank()) {
                user.setName(request.getName());
            }
            if (request.getPhone() != null && !request.getPhone().isBlank()
                    && !request.getPhone().equals(user.getPhone())) {
                if (userRepository.existsByPhoneAndDeletedFalse(request.getPhone())) {
                    throw new BadRequestException("Phone number is already registered: " + request.getPhone());
                }
                user.setPhone(request.getPhone());
            }
            userRepository.save(user);
        }

        if (request.getLicenseExpiry() != null) {
            driver.setLicenseExpiry(request.getLicenseExpiry());
        }
        if (request.getAddress() != null) {
            driver.setAddress(request.getAddress());
        }
        if (request.getDateOfBirth() != null) {
            driver.setDateOfBirth(request.getDateOfBirth());
        }
        if (request.getBloodGroup() != null) {
            driver.setBloodGroup(request.getBloodGroup());
        }
        if (request.getExperienceYears() != null) {
            driver.setExperienceYears(request.getExperienceYears());
        }
        if (request.getStatus() != null) {
            driver.setStatus(request.getStatus());
        }
        if (request.getAssignedBusId() != null) {
            Bus bus = busRepository.findByIdAndDeletedFalse(request.getAssignedBusId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bus", "id", request.getAssignedBusId()));
            driver.setAssignedBus(bus);
        }
        if (request.getEmergencyContactName() != null) {
            driver.setEmergencyContactName(request.getEmergencyContactName());
        }
        if (request.getEmergencyContactPhone() != null) {
            driver.setEmergencyContactPhone(request.getEmergencyContactPhone());
        }
        if (request.getNotes() != null) {
            driver.setNotes(request.getNotes());
        }

        return DriverResponse.fromEntity(driverRepository.save(driver));
    }

    @Transactional
    public DriverResponse assignBus(UUID driverId, UUID busId) {
        Driver driver = findActiveDriver(driverId);
        if (busId == null) {
            driver.setAssignedBus(null);
        } else {
            Bus bus = busRepository.findByIdAndDeletedFalse(busId)
                    .orElseThrow(() -> new ResourceNotFoundException("Bus", "id", busId));
            driver.setAssignedBus(bus);
        }
        return DriverResponse.fromEntity(driverRepository.save(driver));
    }

    @Transactional
    public DriverResponse assignBusByUserId(UUID userId, UUID busId) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "userId", userId));
        return assignBus(driver.getId(), busId);
    }

    @Transactional
    public DriverResponse updateDriverStatus(UUID driverId, DriverStatus status) {
        Driver driver = findActiveDriver(driverId);
        driver.setStatus(status);
        return DriverResponse.fromEntity(driverRepository.save(driver));
    }

    @Transactional
    public DriverResponse updateDriverStatusByUserId(UUID userId, DriverStatus status) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "userId", userId));
        driver.setStatus(status);
        return DriverResponse.fromEntity(driverRepository.save(driver));
    }

    @Transactional
    public DriverResponse updateFcmTokenByUserId(UUID userId, String fcmToken) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "userId", userId));
        driver.setFcmToken(fcmToken);
        return DriverResponse.fromEntity(driverRepository.save(driver));
    }

    @Transactional
    public void deleteDriver(UUID id) {
        Driver driver = findActiveDriver(id);
        driver.setDeleted(true);
        driver.setDeletedAt(LocalDateTime.now());
        driver.setStatus(DriverStatus.OFF_DUTY);
        driver.setAssignedBus(null);

        if (driver.getUser() != null) {
            driver.getUser().setDeleted(true);
            driver.getUser().setDeletedAt(LocalDateTime.now());
            userRepository.save(driver.getUser());
        }

        driverRepository.save(driver);
    }

    private Driver findActiveDriver(UUID id) {
        return driverRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "id", id));
    }
}
