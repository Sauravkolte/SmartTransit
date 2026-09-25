package com.smarttransit.analytics.service;

import com.smarttransit.analytics.dto.*;
import com.smarttransit.entity.*;
import com.smarttransit.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AnalyticsService {

    private final BusRepository busRepository;
    private final RouteRepository routeRepository;
    private final StopRepository stopRepository;
    private final TripRepository tripRepository;
    private final DriverRepository driverRepository;
    private final EmergencyAlertRepository emergencyAlertRepository;
    private final FeedbackRepository feedbackRepository;
    private final FavoriteRepository favoriteRepository;
    private final PassengerRepository passengerRepository;

    public AnalyticsService(BusRepository busRepository,
                            RouteRepository routeRepository,
                            StopRepository stopRepository,
                            TripRepository tripRepository,
                            DriverRepository driverRepository,
                            EmergencyAlertRepository emergencyAlertRepository,
                            FeedbackRepository feedbackRepository,
                            FavoriteRepository favoriteRepository,
                            PassengerRepository passengerRepository) {
        this.busRepository = busRepository;
        this.routeRepository = routeRepository;
        this.stopRepository = stopRepository;
        this.tripRepository = tripRepository;
        this.driverRepository = driverRepository;
        this.emergencyAlertRepository = emergencyAlertRepository;
        this.feedbackRepository = feedbackRepository;
        this.favoriteRepository = favoriteRepository;
        this.passengerRepository = passengerRepository;
    }

    public SystemDashboardOverviewResponse getOverview() {
        SystemDashboardOverviewResponse response = new SystemDashboardOverviewResponse();

        // 1. Fleet KPIs
        long totalBuses = busRepository.countByDeletedFalse();
        long activeBuses = busRepository.countByStatusAndDeletedFalse(BusStatus.ACTIVE);
        long maintenanceBuses = busRepository.countByStatusAndDeletedFalse(BusStatus.MAINTENANCE);
        double utilization = totalBuses > 0 ? ((double) activeBuses / totalBuses) * 100.0 : 0.0;

        response.setTotalBuses(totalBuses);
        response.setActiveBuses(activeBuses);
        response.setMaintenanceBuses(maintenanceBuses);
        response.setFleetUtilizationRate(utilization);

        // 2. Network KPIs
        long activeRoutes = routeRepository.countByStatusAndDeletedFalse(RouteStatus.ACTIVE);
        long totalStops = stopRepository.countByDeletedFalse();
        response.setActiveRoutes(activeRoutes);
        response.setTotalStops(totalStops);

        // 3. Driver KPIs
        long totalDrivers = driverRepository.countByDeletedFalse();
        long availableDrivers = driverRepository.countByStatusAndDeletedFalse(DriverStatus.AVAILABLE);
        long onTripDrivers = driverRepository.countByStatusAndDeletedFalse(DriverStatus.ON_TRIP);
        long activeDrivers = availableDrivers + onTripDrivers;
        response.setTotalDrivers(totalDrivers);
        response.setActiveDrivers(activeDrivers);
        response.setAvailableDrivers(availableDrivers > 0 ? availableDrivers : (activeDrivers > 0 ? activeDrivers : totalDrivers));

        // 4. Today's Trip KPIs
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = LocalDate.now().atTime(LocalTime.MAX);

        long todayScheduled = tripRepository.countByStatusAndScheduledStartTimeBetween(TripStatus.SCHEDULED, startOfDay, endOfDay);
        long todayInProgress = tripRepository.countByStatusAndScheduledStartTimeBetween(TripStatus.IN_PROGRESS, startOfDay, endOfDay);
        long todayCompleted = tripRepository.countByStatusAndScheduledStartTimeBetween(TripStatus.COMPLETED, startOfDay, endOfDay);
        long todayCancelled = tripRepository.countByStatusAndScheduledStartTimeBetween(TripStatus.CANCELLED, startOfDay, endOfDay);

        response.setTodayScheduledTrips(todayScheduled);
        response.setTodayInProgressTrips(todayInProgress);
        response.setTodayCompletedTrips(todayCompleted);
        response.setTodayCancelledTrips(todayCancelled);

        long finishedTrips = todayCompleted + todayCancelled;
        double otpRate = finishedTrips > 0 ? ((double) todayCompleted / finishedTrips) * 100.0 : 100.0;
        response.setOnTimePerformanceRate(otpRate);

        // 5. Safety KPIs
        response.setUnresolvedEmergencyAlerts(emergencyAlertRepository.countByResolvedFalse());

        // 6. Passenger Satisfaction KPIs
        response.setTotalPassengers(passengerRepository.count());
        Double avgRating = feedbackRepository.getOverallAverageRating();
        response.setPassengerSatisfactionScore(avgRating != null ? avgRating : 5.0);
        response.setTotalFeedbackReviews(feedbackRepository.count());

        return response;
    }

    public FleetAnalyticsResponse getFleetAnalytics() {
        FleetAnalyticsResponse response = new FleetAnalyticsResponse();

        long total = busRepository.countByDeletedFalse();
        long active = busRepository.countByStatusAndDeletedFalse(BusStatus.ACTIVE);
        long inactive = busRepository.countByStatusAndDeletedFalse(BusStatus.INACTIVE);
        long maintenance = busRepository.countByStatusAndDeletedFalse(BusStatus.MAINTENANCE);
        long decommissioned = busRepository.countByStatusAndDeletedFalse(BusStatus.OFFLINE)
                + busRepository.countByStatusAndDeletedFalse(BusStatus.BREAKDOWN);

        response.setTotalBuses(total);
        response.setActiveBuses(active);
        response.setInactiveBuses(inactive);
        response.setMaintenanceBuses(maintenance);
        response.setDecommissionedBuses(decommissioned);
        response.setFleetUtilizationRate(total > 0 ? ((double) active / total) * 100.0 : 0.0);

        // Bus type breakdown
        Map<String, Long> typeMap = new HashMap<>();
        for (BusType type : BusType.values()) {
            long c = busRepository.countByBusTypeAndDeletedFalse(type);
            if (c > 0) typeMap.put(type.name(), c);
        }
        response.setBusTypeDistribution(typeMap);

        // Fuel type breakdown
        Map<String, Long> fuelMap = new HashMap<>();
        for (FuelType fuel : FuelType.values()) {
            long c = busRepository.countByFuelTypeAndDeletedFalse(fuel);
            if (c > 0) fuelMap.put(fuel.name(), c);
        }
        response.setFuelTypeDistribution(fuelMap);

        return response;
    }

    public TripPerformanceAnalyticsResponse getTripPerformanceAnalytics() {
        TripPerformanceAnalyticsResponse response = new TripPerformanceAnalyticsResponse();

        long total = tripRepository.count();
        long completed = tripRepository.countByStatus(TripStatus.COMPLETED);
        long scheduled = tripRepository.countByStatus(TripStatus.SCHEDULED);
        long inProgress = tripRepository.countByStatus(TripStatus.IN_PROGRESS);
        long cancelled = tripRepository.countByStatus(TripStatus.CANCELLED);

        response.setTotalTrips(total);
        response.setCompletedTrips(completed);
        response.setScheduledTrips(scheduled);
        response.setInProgressTrips(inProgress);
        response.setCancelledTrips(cancelled);

        // Calculate On-Time Performance (trips delayed by <= 5 mins)
        List<Trip> allTrips = tripRepository.findAll();
        long onTimeCount = 0;
        long delayedCount = 0;
        double totalDelayMinutes = 0;
        int evaluatedTrips = 0;

        Map<UUID, List<Trip>> tripsByRoute = new HashMap<>();

        for (Trip trip : allTrips) {
            if (trip.getRoute() != null) {
                tripsByRoute.computeIfAbsent(trip.getRoute().getId(), k -> new ArrayList<>()).add(trip);
            }

            if (trip.getStatus() == TripStatus.COMPLETED || trip.getStatus() == TripStatus.IN_PROGRESS) {
                evaluatedTrips++;
                int delay = trip.getDelayMinutes();
                totalDelayMinutes += Math.max(0, delay);
                if (delay <= 5) {
                    onTimeCount++;
                } else {
                    delayedCount++;
                }
            }
        }

        response.setOnTimeTrips(onTimeCount);
        response.setDelayedTrips(delayedCount);
        response.setOnTimePerformanceRate(evaluatedTrips > 0 ? ((double) onTimeCount / evaluatedTrips) * 100.0 : 100.0);
        response.setAverageDelayMinutes(evaluatedTrips > 0 ? totalDelayMinutes / evaluatedTrips : 0.0);

        // Route summaries
        List<TripPerformanceAnalyticsResponse.RoutePerformanceSummary> routeSummaries = new ArrayList<>();
        for (Map.Entry<UUID, List<Trip>> entry : tripsByRoute.entrySet()) {
            List<Trip> routeTrips = entry.getValue();
            if (routeTrips.isEmpty()) continue;
            Trip sample = routeTrips.get(0);
            String rNum = sample.getRoute() != null ? sample.getRoute().getRouteNumber() : "Unknown";
            String rName = sample.getRoute() != null ? sample.getRoute().getRouteName() : "Unknown";

            long rOnTime = routeTrips.stream()
                    .filter(t -> t.getDelayMinutes() <= 5)
                    .count();
            double rRate = ((double) rOnTime / routeTrips.size()) * 100.0;

            routeSummaries.add(new TripPerformanceAnalyticsResponse.RoutePerformanceSummary(
                    entry.getKey(), rNum, rName, routeTrips.size(), rRate));
        }

        response.setRoutePerformance(routeSummaries);
        return response;
    }

    public DriverSafetyAnalyticsResponse getDriverSafetyAnalytics() {
        DriverSafetyAnalyticsResponse response = new DriverSafetyAnalyticsResponse();

        long total = driverRepository.countByDeletedFalse();
        long active = driverRepository.countByStatusAndDeletedFalse(DriverStatus.AVAILABLE)
                + driverRepository.countByStatusAndDeletedFalse(DriverStatus.ON_TRIP);
        long offDuty = driverRepository.countByStatusAndDeletedFalse(DriverStatus.OFF_DUTY);
        long suspended = driverRepository.countByStatusAndDeletedFalse(DriverStatus.SUSPENDED);

        response.setTotalDrivers(total);
        response.setActiveDrivers(active);
        response.setOffDutyDrivers(offDuty);
        response.setSuspendedDrivers(suspended);

        // Emergency alerts
        long totalAlerts = emergencyAlertRepository.count();
        long unresolved = emergencyAlertRepository.countByResolvedFalse();
        response.setTotalEmergencyAlerts(totalAlerts);
        response.setUnresolvedEmergencyAlerts(unresolved);
        response.setResolvedEmergencyAlerts(totalAlerts - unresolved);

        Map<String, Long> bySeverity = new HashMap<>();
        for (AlertSeverity s : AlertSeverity.values()) {
            long c = emergencyAlertRepository.countBySeverity(s);
            if (c > 0) bySeverity.put(s.name(), c);
        }
        response.setAlertsBySeverity(bySeverity);

        Map<String, Long> byType = new HashMap<>();
        for (AlertType t : AlertType.values()) {
            long c = emergencyAlertRepository.countByAlertType(t);
            if (c > 0) byType.put(t.name(), c);
        }
        response.setAlertsByType(byType);

        Double avgDriverRating = feedbackRepository.getOverallAverageRating();
        response.setAverageDriverRating(avgDriverRating != null ? avgDriverRating : 5.0);

        return response;
    }

    public PassengerSatisfactionAnalyticsResponse getPassengerSatisfactionAnalytics() {
        PassengerSatisfactionAnalyticsResponse response = new PassengerSatisfactionAnalyticsResponse();

        response.setTotalPassengers(passengerRepository.count());
        Double avg = feedbackRepository.getOverallAverageRating();
        response.setOverallAverageRating(avg != null ? avg : 5.0);
        response.setTotalFeedbackReviews(feedbackRepository.count());

        // Rating distribution
        Map<Integer, Long> dist = new HashMap<>();
        List<Object[]> rawDist = feedbackRepository.getRatingDistribution();
        for (Object[] row : rawDist) {
            if (row[0] != null && row[1] != null) {
                dist.put(((Number) row[0]).intValue(), ((Number) row[1]).longValue());
            }
        }
        response.setRatingDistribution(dist);

        // Top favorites
        List<PassengerSatisfactionAnalyticsResponse.FavoriteItemSummary> favs = new ArrayList<>();
        List<Object[]> rawFavs = favoriteRepository.getTopFavorites();
        for (Object[] row : rawFavs) {
            if (row[0] != null && row[1] != null && row[2] != null) {
                favs.add(new PassengerSatisfactionAnalyticsResponse.FavoriteItemSummary(
                        row[0].toString(),
                        (UUID) row[1],
                        ((Number) row[2]).longValue()
                ));
            }
        }
        response.setTopFavorites(favs);

        return response;
    }
}
