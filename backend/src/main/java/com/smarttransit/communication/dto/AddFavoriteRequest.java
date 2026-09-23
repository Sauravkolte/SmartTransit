package com.smarttransit.communication.dto;

import com.smarttransit.entity.FavoriteEntityType;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public class AddFavoriteRequest {

    @NotNull(message = "Entity type is required (ROUTE, BUS, STOP)")
    private FavoriteEntityType entityType;

    @NotNull(message = "Entity ID is required")
    private UUID entityId;

    public AddFavoriteRequest() {
    }

    public AddFavoriteRequest(FavoriteEntityType entityType, UUID entityId) {
        this.entityType = entityType;
        this.entityId = entityId;
    }

    public FavoriteEntityType getEntityType() {
        return entityType;
    }

    public void setEntityType(FavoriteEntityType entityType) {
        this.entityType = entityType;
    }

    public UUID getEntityId() {
        return entityId;
    }

    public void setEntityId(UUID entityId) {
        this.entityId = entityId;
    }
}
