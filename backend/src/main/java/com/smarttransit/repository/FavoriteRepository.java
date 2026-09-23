package com.smarttransit.repository;

import com.smarttransit.entity.Favorite;
import com.smarttransit.entity.FavoriteEntityType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface FavoriteRepository extends JpaRepository<Favorite, UUID> {

    List<Favorite> findByUserIdOrderByCreatedAtDesc(UUID userId);

    Optional<Favorite> findByUserIdAndEntityTypeAndEntityId(UUID userId, FavoriteEntityType entityType, UUID entityId);

    boolean existsByUserIdAndEntityTypeAndEntityId(UUID userId, FavoriteEntityType entityType, UUID entityId);

    void deleteByUserIdAndEntityTypeAndEntityId(UUID userId, FavoriteEntityType entityType, UUID entityId);
}
