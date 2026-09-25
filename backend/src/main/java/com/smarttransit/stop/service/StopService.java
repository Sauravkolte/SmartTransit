package com.smarttransit.stop.service;

import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.Stop;
import com.smarttransit.entity.StopStatus;
import com.smarttransit.exception.BadRequestException;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.StopRepository;
import com.smarttransit.stop.dto.CreateStopRequest;
import com.smarttransit.stop.dto.StopResponse;
import com.smarttransit.stop.dto.UpdateStopRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class StopService {

    private final StopRepository stopRepository;

    public StopService(StopRepository stopRepository) {
        this.stopRepository = stopRepository;
    }

    @Transactional(readOnly = true)
    public PagedResponse<StopResponse> getAllStops(Pageable pageable) {
        Page<Stop> page = stopRepository.findByDeletedFalse(pageable);
        return PagedResponse.of(page.map(StopResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public List<StopResponse> getActiveStops() {
        return stopRepository.findByStatusAndDeletedFalse(StopStatus.ACTIVE).stream()
                .filter(s -> s.getStopCode() == null || (!s.getStopCode().startsWith("STP-17") && !s.getStopCode().toUpperCase().contains("TEST")))
                .map(StopResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PagedResponse<StopResponse> getStopsByStatus(StopStatus status, Pageable pageable) {
        Page<Stop> page = stopRepository.findByStatusAndDeletedFalse(status, pageable);
        return PagedResponse.of(page.map(StopResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<StopResponse> searchStops(String query, Pageable pageable) {
        Page<Stop> page = stopRepository.searchStops(query, pageable);
        return PagedResponse.of(page.map(StopResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public List<StopResponse> getNearbyStops(double lat, double lon, double radiusKm) {
        return stopRepository.findNearbyStops(lat, lon, radiusKm).stream()
                .filter(s -> s.getStopCode() == null || (!s.getStopCode().startsWith("STP-17") && !s.getStopCode().toUpperCase().contains("TEST")))
                .map(StopResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public StopResponse getStopById(UUID id) {
        Stop stop = findActiveStop(id);
        return StopResponse.fromEntity(stop);
    }

    @Transactional
    public StopResponse createStop(CreateStopRequest request) {
        if (request.getStopCode() != null && !request.getStopCode().isBlank()
                && stopRepository.existsByStopCodeAndDeletedFalse(request.getStopCode())) {
            throw new BadRequestException("Stop code already exists: " + request.getStopCode());
        }

        Stop stop = new Stop();
        stop.setStopName(request.getStopName());
        stop.setStopCode(request.getStopCode());
        stop.setLatitude(request.getLatitude());
        stop.setLongitude(request.getLongitude());
        stop.setAddress(request.getAddress());
        stop.setLandmark(request.getLandmark());
        stop.setStatus(request.getStatus() != null ? request.getStatus() : StopStatus.ACTIVE);

        Stop savedStop = stopRepository.save(stop);
        return StopResponse.fromEntity(savedStop);
    }

    @Transactional
    public StopResponse updateStop(UUID id, UpdateStopRequest request) {
        Stop stop = findActiveStop(id);

        if (request.getStopCode() != null && !request.getStopCode().isBlank()
                && !request.getStopCode().equals(stop.getStopCode())) {
            if (stopRepository.existsByStopCodeAndDeletedFalse(request.getStopCode())) {
                throw new BadRequestException("Stop code already exists: " + request.getStopCode());
            }
            stop.setStopCode(request.getStopCode());
        }

        if (request.getStopName() != null && !request.getStopName().isBlank()) {
            stop.setStopName(request.getStopName());
        }
        if (request.getLatitude() != null) {
            stop.setLatitude(request.getLatitude());
        }
        if (request.getLongitude() != null) {
            stop.setLongitude(request.getLongitude());
        }
        if (request.getAddress() != null) {
            stop.setAddress(request.getAddress());
        }
        if (request.getLandmark() != null) {
            stop.setLandmark(request.getLandmark());
        }
        if (request.getStatus() != null) {
            stop.setStatus(request.getStatus());
        }

        Stop updatedStop = stopRepository.save(stop);
        return StopResponse.fromEntity(updatedStop);
    }

    @Transactional
    public void deleteStop(UUID id) {
        Stop stop = findActiveStop(id);
        stop.setDeleted(true);
        stop.setDeletedAt(LocalDateTime.now());
        stop.setStatus(StopStatus.INACTIVE);
        stopRepository.save(stop);
    }

    private Stop findActiveStop(UUID id) {
        return stopRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stop", "id", id));
    }
}
