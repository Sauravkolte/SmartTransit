package com.smarttransit.driver.data.repository;

import android.content.Context;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;

import com.smarttransit.driver.data.api.ApiClient;
import com.smarttransit.driver.data.api.TripApiService;
import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.DriverTripActionRequest;
import com.smarttransit.driver.data.model.RouteDetailDto;
import com.smarttransit.driver.data.model.TripDto;
import com.smarttransit.driver.util.Resource;
import com.smarttransit.driver.util.SessionManager;

import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class TripRepository {

    private final TripApiService tripApiService;
    private final SessionManager sessionManager;

    public TripRepository(Context context) {
        this.tripApiService = ApiClient.getInstance(context).getTripApiService();
        this.sessionManager = SessionManager.getInstance(context);
    }

    public LiveData<Resource<List<TripDto>>> getMyTrips(String status) {
        MutableLiveData<Resource<List<TripDto>>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        tripApiService.getMyTrips(status).enqueue(new Callback<ApiResponse<List<TripDto>>>() {
            @Override
            public void onResponse(Call<ApiResponse<List<TripDto>>> call, Response<ApiResponse<List<TripDto>>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    result.setValue(Resource.success(response.body().getData()));
                } else {
                    String msg = (response.body() != null && response.body().getMessage() != null)
                            ? response.body().getMessage()
                            : "Failed to retrieve assigned trips";
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<List<TripDto>>> call, Throwable t) {
                result.setValue(Resource.error("Network error: " + t.getMessage(), null));
            }
        });

        return result;
    }

    public LiveData<Resource<TripDto>> startTrip(String tripId, DriverTripActionRequest request) {
        MutableLiveData<Resource<TripDto>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        tripApiService.startTrip(tripId, request).enqueue(new Callback<ApiResponse<TripDto>>() {
            @Override
            public void onResponse(Call<ApiResponse<TripDto>> call, Response<ApiResponse<TripDto>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    TripDto trip = response.body().getData();
                    sessionManager.setDutyStatus("ON_TRIP");
                    try {
                        long numericTripId = Long.parseLong(tripId);
                        sessionManager.setActiveTripId(numericTripId);
                    } catch (NumberFormatException ignored) {
                        sessionManager.setActiveTripId(1L);
                    }
                    result.setValue(Resource.success(trip));
                } else {
                    String msg = (response.body() != null && response.body().getMessage() != null)
                            ? response.body().getMessage()
                            : "Failed to start trip";
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<TripDto>> call, Throwable t) {
                result.setValue(Resource.error("Network error: " + t.getMessage(), null));
            }
        });

        return result;
    }

    public LiveData<Resource<TripDto>> pauseTrip(String tripId, DriverTripActionRequest request) {
        MutableLiveData<Resource<TripDto>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        tripApiService.pauseTrip(tripId, request).enqueue(new Callback<ApiResponse<TripDto>>() {
            @Override
            public void onResponse(Call<ApiResponse<TripDto>> call, Response<ApiResponse<TripDto>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    sessionManager.setDutyStatus("ON_BREAK");
                    result.setValue(Resource.success(response.body().getData()));
                } else {
                    String msg = (response.body() != null && response.body().getMessage() != null)
                            ? response.body().getMessage()
                            : "Failed to pause trip";
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<TripDto>> call, Throwable t) {
                result.setValue(Resource.error("Network error: " + t.getMessage(), null));
            }
        });

        return result;
    }

    public LiveData<Resource<TripDto>> resumeTrip(String tripId, DriverTripActionRequest request) {
        MutableLiveData<Resource<TripDto>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        tripApiService.resumeTrip(tripId, request).enqueue(new Callback<ApiResponse<TripDto>>() {
            @Override
            public void onResponse(Call<ApiResponse<TripDto>> call, Response<ApiResponse<TripDto>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    sessionManager.setDutyStatus("ON_TRIP");
                    result.setValue(Resource.success(response.body().getData()));
                } else {
                    String msg = (response.body() != null && response.body().getMessage() != null)
                            ? response.body().getMessage()
                            : "Failed to resume trip";
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<TripDto>> call, Throwable t) {
                result.setValue(Resource.error("Network error: " + t.getMessage(), null));
            }
        });

        return result;
    }

    public LiveData<Resource<TripDto>> completeTrip(String tripId, DriverTripActionRequest request) {
        MutableLiveData<Resource<TripDto>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        tripApiService.completeTrip(tripId, request).enqueue(new Callback<ApiResponse<TripDto>>() {
            @Override
            public void onResponse(Call<ApiResponse<TripDto>> call, Response<ApiResponse<TripDto>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    sessionManager.setActiveTripId(null);
                    sessionManager.setDutyStatus("ON_DUTY");
                    result.setValue(Resource.success(response.body().getData()));
                } else {
                    String msg = (response.body() != null && response.body().getMessage() != null)
                            ? response.body().getMessage()
                            : "Failed to complete trip";
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<TripDto>> call, Throwable t) {
                result.setValue(Resource.error("Network error: " + t.getMessage(), null));
            }
        });

        return result;
    }

    public LiveData<Resource<RouteDetailDto>> getRouteDetails(String routeId) {
        MutableLiveData<Resource<RouteDetailDto>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        tripApiService.getRouteDetails(routeId).enqueue(new Callback<ApiResponse<RouteDetailDto>>() {
            @Override
            public void onResponse(Call<ApiResponse<RouteDetailDto>> call, Response<ApiResponse<RouteDetailDto>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    result.setValue(Resource.success(response.body().getData()));
                } else {
                    String msg = (response.body() != null && response.body().getMessage() != null)
                            ? response.body().getMessage()
                            : "Failed to fetch route itinerary";
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<RouteDetailDto>> call, Throwable t) {
                result.setValue(Resource.error("Network error: " + t.getMessage(), null));
            }
        });

        return result;
    }
}
