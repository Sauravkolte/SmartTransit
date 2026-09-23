package com.smarttransit.communication.service;

import com.smarttransit.communication.dto.AddFavoriteRequest;
import com.smarttransit.communication.dto.FavoriteResponse;
import com.smarttransit.entity.*;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.BusRepository;
import com.smarttransit.repository.FavoriteRepository;
import com.smarttransit.repository.RouteRepository;
import com.smarttransit.repository.StopRepository;
import com.smarttransit.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final UserRepository userRepository;
    private final RouteRepository routeRepository;
    private final BusRepository busRepository;
    private final StopRepository stopRepository;

    public FavoriteService(FavoriteRepository favoriteRepository,
                           UserRepository userRepository,
                           RouteRepository routeRepository,
                           BusRepository busRepository,
                           StopRepository stopRepository) {
        this.favoriteRepository = favoriteRepository;
        this.userRepository = userRepository;
        this.routeRepository = routeRepository;
        this.busRepository = busRepository;
        this.stopRepository = stopRepository;
    }

    public FavoriteResponse addFavorite(UUID userId, AddFavoriteRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        Optional<Favorite> existing = favoriteRepository.findByUserIdAndEntityTypeAndEntityId(
                userId, request.getEntityType(), request.getEntityId());
        if (existing.isPresent()) {
            return enrichFavorite(existing.get());
        }

        // Validate entity existence
        validateEntityExists(request.getEntityType(), request.getEntityId());

        Favorite favorite = new Favorite();
        favorite.setUser(user);
        favorite.setEntityType(request.getEntityType());
        favorite.setEntityId(request.getEntityId());
        favorite.setCreatedAt(LocalDateTime.now());

        Favorite saved = favoriteRepository.save(favorite);
        return enrichFavorite(saved);
    }

    @Transactional(readOnly = true)
    public List<FavoriteResponse> getUserFavorites(UUID userId) {
        return favoriteRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::enrichFavorite)
                .collect(Collectors.toList());
    }

    public void removeFavorite(UUID userId, UUID favoriteId) {
        Favorite favorite = favoriteRepository.findById(favoriteId)
                .orElseThrow(() -> new ResourceNotFoundException("Favorite not found with id: " + favoriteId));

        if (!favorite.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Favorite not found or access denied for id: " + favoriteId);
        }

        favoriteRepository.delete(favorite);
    }

    public void removeFavoriteByEntity(UUID userId, FavoriteEntityType entityType, UUID entityId) {
        favoriteRepository.findByUserIdAndEntityTypeAndEntityId(userId, entityType, entityId)
                .ifPresent(favoriteRepository::delete);
    }

    private void validateEntityExists(FavoriteEntityType entityType, UUID entityId) {
        switch (entityType) {
            case ROUTE:
                if (!routeRepository.existsById(entityId)) {
                    throw new ResourceNotFoundException("Route not found with id: " + entityId);
                }
                break;
            case BUS:
                if (!busRepository.existsById(entityId)) {
                    throw new ResourceNotFoundException("Bus not found with id: " + entityId);
                }
                break;
            case STOP:
                if (!stopRepository.existsById(entityId)) {
                    throw new ResourceNotFoundException("Stop not found with id: " + entityId);
                }
                break;
            default:
                throw new IllegalArgumentException("Unsupported favorite entity type: " + entityType);
        }
    }

    private FavoriteResponse enrichFavorite(Favorite favorite) {
        String name = "Unknown";
        String details = "";

        if (favorite.getEntityType() == FavoriteEntityType.ROUTE) {
            Optional<Route> routeOpt = routeRepository.findById(favorite.getEntityId());
            if (routeOpt.isPresent()) {
                Route route = routeOpt.get();
                name = route.getRouteNumber() + " - " + route.getRouteName();
                details = route.getSource() + " to " + route.getDestination();
            }
        } else if (favorite.getEntityType() == FavoriteEntityType.BUS) {
            Optional<Bus> busOpt = busRepository.findById(favorite.getEntityId());
            if (busOpt.isPresent()) {
                Bus bus = busOpt.get();
                name = bus.getRegistrationNumber() + " (" + bus.getBusNumber() + ")";
                details = bus.getModel() != null ? bus.getModel() : "Bus";
            }
        } else if (favorite.getEntityType() == FavoriteEntityType.STOP) {
            Optional<Stop> stopOpt = stopRepository.findById(favorite.getEntityId());
            if (stopOpt.isPresent()) {
                Stop stop = stopOpt.get();
                name = stop.getStopName();
                details = stop.getAddress() != null ? stop.getAddress() : stop.getStopCode();
            }
        }

        return FavoriteResponse.from(favorite, name, details);
    }
}
