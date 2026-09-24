package com.smarttransit.driver.data.api;

import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.DriverTripActionRequest;
import com.smarttransit.driver.data.model.RouteDetailDto;
import com.smarttransit.driver.data.model.TripDto;

import java.util.List;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.POST;
import retrofit2.http.Path;
import retrofit2.http.Query;

public interface TripApiService {

    @GET("driver/trips")
    Call<ApiResponse<List<TripDto>>> getMyTrips(@Query("status") String status);

    @POST("driver/trips/{id}/start")
    Call<ApiResponse<TripDto>> startTrip(@Path("id") String tripId, @Body DriverTripActionRequest request);

    @POST("driver/trips/{id}/pause")
    Call<ApiResponse<TripDto>> pauseTrip(@Path("id") String tripId, @Body DriverTripActionRequest request);

    @POST("driver/trips/{id}/resume")
    Call<ApiResponse<TripDto>> resumeTrip(@Path("id") String tripId, @Body DriverTripActionRequest request);

    @POST("driver/trips/{id}/complete")
    Call<ApiResponse<TripDto>> completeTrip(@Path("id") String tripId, @Body DriverTripActionRequest request);

    @GET("routes/{id}/details")
    Call<ApiResponse<RouteDetailDto>> getRouteDetails(@Path("id") String routeId);
}
