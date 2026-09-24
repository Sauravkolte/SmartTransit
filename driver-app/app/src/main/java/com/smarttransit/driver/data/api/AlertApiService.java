package com.smarttransit.driver.data.api;

import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.EmergencyAlertRequest;
import com.smarttransit.driver.data.model.EmergencyAlertResponse;

import java.util.List;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.POST;

public interface AlertApiService {

    @POST("driver/alerts/emergency")
    Call<ApiResponse<EmergencyAlertResponse>> sendEmergencyAlert(@Body EmergencyAlertRequest request);

    @GET("driver/alerts/my-alerts")
    Call<ApiResponse<List<EmergencyAlertResponse>>> getMyAlerts();
}
