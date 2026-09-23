package com.smarttransit.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "route_stops")
public class RouteStop {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "route_id", nullable = false)
    private Route route;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "stop_id", nullable = false)
    private Stop stop;

    @Column(name = "sequence_number", nullable = false)
    private int sequenceNumber;

    @Column(name = "distance_from_start_km", precision = 8, scale = 2)
    private BigDecimal distanceFromStartKm;

    @Column(name = "estimated_time_from_start_min")
    private Integer estimatedTimeFromStartMin;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public RouteStop() {
    }

    public RouteStop(Route route, Stop stop, int sequenceNumber, BigDecimal distanceFromStartKm, Integer estimatedTimeFromStartMin) {
        this.route = route;
        this.stop = stop;
        this.sequenceNumber = sequenceNumber;
        this.distanceFromStartKm = distanceFromStartKm;
        this.estimatedTimeFromStartMin = estimatedTimeFromStartMin;
        this.createdAt = LocalDateTime.now();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Route getRoute() {
        return route;
    }

    public void setRoute(Route route) {
        this.route = route;
    }

    public Stop getStop() {
        return stop;
    }

    public void setStop(Stop stop) {
        this.stop = stop;
    }

    public int getSequenceNumber() {
        return sequenceNumber;
    }

    public void setSequenceNumber(int sequenceNumber) {
        this.sequenceNumber = sequenceNumber;
    }

    public BigDecimal getDistanceFromStartKm() {
        return distanceFromStartKm;
    }

    public void setDistanceFromStartKm(BigDecimal distanceFromStartKm) {
        this.distanceFromStartKm = distanceFromStartKm;
    }

    public Integer getEstimatedTimeFromStartMin() {
        return estimatedTimeFromStartMin;
    }

    public void setEstimatedTimeFromStartMin(Integer estimatedTimeFromStartMin) {
        this.estimatedTimeFromStartMin = estimatedTimeFromStartMin;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
