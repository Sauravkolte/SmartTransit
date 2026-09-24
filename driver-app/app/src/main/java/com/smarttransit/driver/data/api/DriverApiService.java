package com.smarttransit.driver.data.api;

import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.BatchGpsRequest;
import com.smarttransit.driver.data.model.DriverProfileResponse;
import com.smarttransit.driver.data.model.GpsLocationDto;

import java.util.Map;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.PATCH;
import retrofit2.http.POST;

public interface DriverApiService {

    @GET("driver/profile")
    Call<ApiResponse<DriverProfileResponse>> getProfile();

    @PATCH("driver/status")
    Call<ApiResponse<DriverProfileResponse>> updateDutyStatus(@Body Map<String, String> statusBody);

    @POST("driver/device-token")
    Call<ApiResponse<Void>> registerDeviceToken(@Body Map<String, String> tokenBody);

    @PATCH("driver/fcm-token")
    Call<ApiResponse<DriverProfileResponse>> updateFcmToken(@Body Map<String, String> fcmBody);

    @POST("tracking/location")
    Call<ApiResponse<Void>> sendLocation(@Body GpsLocationDto locationDto);

    @POST("tracking/location/batch")
    Call<ApiResponse<Map<String, Object>>> sendBatchLocations(@Body BatchGpsRequest batchRequest);
}
