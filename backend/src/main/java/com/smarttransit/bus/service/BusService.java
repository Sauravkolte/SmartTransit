package com.smarttransit.bus.service;

import com.smarttransit.bus.dto.BusLocationUpdateDto;
import com.smarttransit.bus.dto.BusResponse;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.bus.dto.UpdateBusRequest;
import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.Bus;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import com.smarttransit.exception.BadRequestException;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.BusRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class BusService {

    private final BusRepository busRepository;

    public BusService(BusRepository busRepository) {
        this.busRepository = busRepository;
    }

    @Transactional(readOnly = true)
    public PagedResponse<BusResponse> getAllBuses(Pageable pageable) {
        Page<Bus> page = busRepository.findByDeletedFalse(pageable);
        return PagedResponse.of(page.map(BusResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<BusResponse> getBusesByStatus(BusStatus status, Pageable pageable) {
        Page<Bus> page = busRepository.findByStatusAndDeletedFalse(status, pageable);
        return PagedResponse.of(page.map(BusResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<BusResponse> getBusesByType(BusType busType, Pageable pageable) {
        Page<Bus> page = busRepository.findByBusTypeAndDeletedFalse(busType, pageable);
        return PagedResponse.of(page.map(BusResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<BusResponse> searchBuses(String query, Pageable pageable) {
        Page<Bus> page = busRepository.searchBuses(query, pageable);
        return PagedResponse.of(page.map(BusResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public List<BusResponse> getActiveBuses() {
        return busRepository.findByStatusAndDeletedFalse(BusStatus.ACTIVE).stream()
                .map(BusResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public BusResponse getBusById(UUID id) {
        Bus bus = findActiveBus(id);
        return BusResponse.fromEntity(bus);
    }

    @Transactional
    public BusResponse createBus(CreateBusRequest request) {
        if (busRepository.existsByRegistrationNumberAndDeletedFalse(request.getRegistrationNumber())) {
            throw new BadRequestException("Registration number is already in use: " + request.getRegistrationNumber());
        }

        if (busRepository.existsByBusNumberAndDeletedFalse(request.getBusNumber())) {
            throw new BadRequestException("Bus number is already in use: " + request.getBusNumber());
        }

        Bus bus = new Bus();
        bus.setRegistrationNumber(request.getRegistrationNumber());
        bus.setBusNumber(request.getBusNumber());
        bus.setBusType(request.getBusType());
        bus.setCapacity(request.getCapacity());
        bus.setManufacturer(request.getManufacturer());
        bus.setModel(request.getModel());
        bus.setManufacturingYear(request.getManufacturingYear());
        bus.setFuelType(request.getFuelType());
        bus.setStatus(request.getStatus() != null ? request.getStatus() : BusStatus.INACTIVE);
        bus.setInsuranceNumber(request.getInsuranceNumber());
        bus.setInsuranceExpiry(request.getInsuranceExpiry());
        bus.setFitnessCertificateExpiry(request.getFitnessCertificateExpiry());
        bus.setImageUrl(request.getImageUrl());

        return BusResponse.fromEntity(busRepository.save(bus));
    }

    @Transactional
    public BusResponse updateBus(UUID id, UpdateBusRequest request) {
        Bus bus = findActiveBus(id);

        if (request.getBusNumber() != null && !request.getBusNumber().isBlank()
                && !request.getBusNumber().equals(bus.getBusNumber())) {
            if (busRepository.existsByBusNumberAndDeletedFalse(request.getBusNumber())) {
                throw new BadRequestException("Bus number is already in use: " + request.getBusNumber());
            }
            bus.setBusNumber(request.getBusNumber());
        }

        if (request.getBusType() != null) {
            bus.setBusType(request.getBusType());
        }
        if (request.getCapacity() != null) {
            bus.setCapacity(request.getCapacity());
        }
        if (request.getManufacturer() != null) {
            bus.setManufacturer(request.getManufacturer());
        }
        if (request.getModel() != null) {
            bus.setModel(request.getModel());
        }
        if (request.getManufacturingYear() != null) {
            bus.setManufacturingYear(request.getManufacturingYear());
        }
        if (request.getFuelType() != null) {
            bus.setFuelType(request.getFuelType());
        }
        if (request.getStatus() != null) {
            bus.setStatus(request.getStatus());
        }
        if (request.getInsuranceNumber() != null) {
            bus.setInsuranceNumber(request.getInsuranceNumber());
        }
        if (request.getInsuranceExpiry() != null) {
            bus.setInsuranceExpiry(request.getInsuranceExpiry());
        }
        if (request.getFitnessCertificateExpiry() != null) {
            bus.setFitnessCertificateExpiry(request.getFitnessCertificateExpiry());
        }
        if (request.getImageUrl() != null) {
            bus.setImageUrl(request.getImageUrl());
        }

        return BusResponse.fromEntity(busRepository.save(bus));
    }

    @Transactional
    public BusResponse updateBusStatus(UUID id, BusStatus status) {
        Bus bus = findActiveBus(id);
        bus.setStatus(status);
        return BusResponse.fromEntity(busRepository.save(bus));
    }

    @Transactional
    public BusResponse updateBusLocation(UUID id, BusLocationUpdateDto locationDto) {
        Bus bus = findActiveBus(id);
        bus.setCurrentLatitude(locationDto.getLatitude());
        bus.setCurrentLongitude(locationDto.getLongitude());
        bus.setCurrentSpeed(locationDto.getSpeed());
        bus.setCurrentBearing(locationDto.getBearing());
        bus.setLastLocationUpdate(LocalDateTime.now());
        return BusResponse.fromEntity(busRepository.save(bus));
    }

    @Transactional
    public void deleteBus(UUID id) {
        Bus bus = findActiveBus(id);
        bus.setDeleted(true);
        bus.setDeletedAt(LocalDateTime.now());
        bus.setStatus(BusStatus.INACTIVE);
        busRepository.save(bus);
    }

    private Bus findActiveBus(UUID id) {
        return busRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bus", "id", id));
    }
}
