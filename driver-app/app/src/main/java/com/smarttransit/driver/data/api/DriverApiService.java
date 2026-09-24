package com.smarttransit.driver.data.api;

import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.BatchGpsRequest;
import com.smarttransit.driver.data.model.DriverProfileResponse;
import com.smarttransit.driver.data.model.GpsLocationDto;
import java.util.Map;
import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.POST;
import retrofit2.http.PUT;

public interface DriverApiService {

    @GET("drivers/profile")
    Call<ApiResponse<DriverProfileResponse>> getProfile();

    @POST("tracking/location")
    Call<ApiResponse<Void>> sendLocation(@Body GpsLocationDto locationDto);

    @POST("tracking/location/batch")
    Call<ApiResponse<Map<String, Object>>> sendBatchLocations(@Body BatchGpsRequest batchRequest);

    @PUT("drivers/duty-status")
    Call<ApiResponse<Void>> updateDutyStatus(@Body Map<String, String> statusBody);
}
