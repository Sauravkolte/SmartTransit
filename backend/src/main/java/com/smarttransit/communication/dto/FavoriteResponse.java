package com.smarttransit.communication.dto;

import com.smarttransit.entity.Favorite;
import com.smarttransit.entity.FavoriteEntityType;

import java.time.LocalDateTime;
import java.util.UUID;

public class FavoriteResponse {

    private UUID id;
    private UUID userId;
    private FavoriteEntityType entityType;
    private UUID entityId;
    private String entityName;
    private String entityDetails;
    private LocalDateTime createdAt;

    public FavoriteResponse() {
    }

    public static FavoriteResponse from(Favorite favorite, String entityName, String entityDetails) {
        if (favorite == null) return null;
        FavoriteResponse response = new FavoriteResponse();
        response.setId(favorite.getId());
        if (favorite.getUser() != null) {
            response.setUserId(favorite.getUser().getId());
        }
        response.setEntityType(favorite.getEntityType());
        response.setEntityId(favorite.getEntityId());
        response.setEntityName(entityName);
        response.setEntityDetails(entityDetails);
        response.setCreatedAt(favorite.getCreatedAt());
        return response;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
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

    public String getEntityName() {
        return entityName;
    }

    public void setEntityName(String entityName) {
        this.entityName = entityName;
    }

    public String getEntityDetails() {
        return entityDetails;
    }

    public void setEntityDetails(String entityDetails) {
        this.entityDetails = entityDetails;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
