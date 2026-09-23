package com.smarttransit.communication.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.communication.dto.AddFavoriteRequest;
import com.smarttransit.communication.dto.FavoriteResponse;
import com.smarttransit.communication.service.FavoriteService;
import com.smarttransit.entity.FavoriteEntityType;
import com.smarttransit.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/passenger/favorites")
@PreAuthorize("hasAnyRole('PASSENGER', 'ADMIN')")
@Tag(name = "Passenger Favorites", description = "Endpoints for bookmarking and managing favorite routes, buses, and stops")
public class PassengerFavoriteController {

    private final FavoriteService favoriteService;

    public PassengerFavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    @Operation(summary = "Get list of all bookmarked favorites for authenticated passenger")
    public ApiResponse<List<FavoriteResponse>> getFavorites(@AuthenticationPrincipal UserPrincipal principal) {
        List<FavoriteResponse> responses = favoriteService.getUserFavorites(principal.getId());
        return ApiResponse.success("Favorites retrieved successfully", responses);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a new route, bus, or stop to passenger favorites")
    public ApiResponse<FavoriteResponse> addFavorite(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AddFavoriteRequest request) {
        FavoriteResponse response = favoriteService.addFavorite(principal.getId(), request);
        return ApiResponse.success("Favorite saved successfully", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Remove favorite by favorite ID")
    public ApiResponse<Void> removeFavorite(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        favoriteService.removeFavorite(principal.getId(), id);
        return ApiResponse.success("Favorite removed successfully", null);
    }

    @DeleteMapping("/entity/{entityType}/{entityId}")
    @Operation(summary = "Remove favorite by entity type and ID")
    public ApiResponse<Void> removeFavoriteByEntity(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable FavoriteEntityType entityType,
            @PathVariable UUID entityId) {
        favoriteService.removeFavoriteByEntity(principal.getId(), entityType, entityId);
        return ApiResponse.success("Favorite removed successfully", null);
    }
}
