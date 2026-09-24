package com.smarttransit.driver.ui.trip;

import android.app.Application;
import androidx.annotation.NonNull;
import androidx.lifecycle.AndroidViewModel;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MediatorLiveData;
import androidx.lifecycle.MutableLiveData;

import com.smarttransit.driver.data.model.DriverTripActionRequest;
import com.smarttransit.driver.data.model.RouteDetailDto;
import com.smarttransit.driver.data.model.RouteStopDto;
import com.smarttransit.driver.data.model.TripDto;
import com.smarttransit.driver.data.repository.TripRepository;
import com.smarttransit.driver.util.Resource;

import java.util.List;

public class TripViewModel extends AndroidViewModel {

    private final TripRepository tripRepository;

    private final MediatorLiveData<Resource<List<TripDto>>> tripsResult = new MediatorLiveData<>();
    private final MediatorLiveData<Resource<TripDto>> tripActionResult = new MediatorLiveData<>();
    private final MediatorLiveData<Resource<RouteDetailDto>> routeDetailsResult = new MediatorLiveData<>();

    private final MutableLiveData<TripDto> activeTrip = new MutableLiveData<>();
    private final MutableLiveData<Integer> currentStopIndex = new MutableLiveData<>(0);
    private final MutableLiveData<Integer> passengerCount = new MutableLiveData<>(0);

    public TripViewModel(@NonNull Application application) {
        super(application);
        this.tripRepository = new TripRepository(application);
    }

    public LiveData<Resource<List<TripDto>>> getTripsResult() {
        return tripsResult;
    }

    public LiveData<Resource<TripDto>> getTripActionResult() {
        return tripActionResult;
    }

    public LiveData<Resource<RouteDetailDto>> getRouteDetailsResult() {
        return routeDetailsResult;
    }

    public LiveData<TripDto> getActiveTrip() {
        return activeTrip;
    }

    public void setActiveTrip(TripDto trip) {
        this.activeTrip.setValue(trip);
        if (trip != null && trip.getRouteId() != null) {
            loadRouteDetails(trip.getRouteId());
        }
    }

    public LiveData<Integer> getCurrentStopIndex() {
        return currentStopIndex;
    }

    public LiveData<Integer> getPassengerCount() {
        return passengerCount;
    }

    public void incrementPassengerCount(int delta) {
        int current = passengerCount.getValue() != null ? passengerCount.getValue() : 0;
        int next = Math.max(0, current + delta);
        passengerCount.setValue(next);
    }

    public void advanceStop(List<RouteStopDto> stops) {
        int idx = currentStopIndex.getValue() != null ? currentStopIndex.getValue() : 0;
        if (stops != null && idx < stops.size()) {
            stops.get(idx).setVisited(true);
            stops.get(idx).setCurrent(false);

            int nextIdx = idx + 1;
            if (nextIdx < stops.size()) {
                stops.get(nextIdx).setCurrent(true);
            }
            currentStopIndex.setValue(nextIdx);
        }
    }

    public void loadMyTrips(String status) {
        LiveData<Resource<List<TripDto>>> source = tripRepository.getMyTrips(status);
        tripsResult.addSource(source, resource -> {
            tripsResult.setValue(resource);
            if (resource.status != Resource.Status.LOADING) {
                tripsResult.removeSource(source);
            }
        });
    }

    public void loadRouteDetails(String routeId) {
        LiveData<Resource<RouteDetailDto>> source = tripRepository.getRouteDetails(routeId);
        routeDetailsResult.addSource(source, resource -> {
            routeDetailsResult.setValue(resource);
            if (resource.status != Resource.Status.LOADING) {
                routeDetailsResult.removeSource(source);
            }
        });
    }

    public void startTrip(String tripId, double lat, double lng) {
        DriverTripActionRequest req = new DriverTripActionRequest(lat, lng, passengerCount.getValue(), "Driver initiated journey");
        executeAction(tripRepository.startTrip(tripId, req));
    }

    public void pauseTrip(String tripId, String reason) {
        DriverTripActionRequest req = new DriverTripActionRequest(null, null, passengerCount.getValue(), reason);
        executeAction(tripRepository.pauseTrip(tripId, req));
    }

    public void resumeTrip(String tripId) {
        DriverTripActionRequest req = new DriverTripActionRequest(null, null, passengerCount.getValue(), "Resumed journey");
        executeAction(tripRepository.resumeTrip(tripId, req));
    }

    public void completeTrip(String tripId, double distanceKm) {
        DriverTripActionRequest req = new DriverTripActionRequest();
        req.setDistanceTravelledKm(distanceKm);
        req.setPassengerCount(passengerCount.getValue());
        req.setNotes("Trip finished at destination terminus");
        executeAction(tripRepository.completeTrip(tripId, req));
    }

    private void executeAction(LiveData<Resource<TripDto>> source) {
        tripActionResult.addSource(source, resource -> {
            tripActionResult.setValue(resource);
            if (resource.status == Resource.Status.SUCCESS && resource.data != null) {
                activeTrip.setValue(resource.data);
            }
            if (resource.status != Resource.Status.LOADING) {
                tripActionResult.removeSource(source);
            }
        });
    }
}
