package com.smarttransit.driver.data.api;

import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.AuthResponse;
import com.smarttransit.driver.data.model.LoginRequest;
import com.smarttransit.driver.data.model.UserDto;
import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.POST;
import retrofit2.http.Query;

public interface AuthApiService {

    @POST("auth/login")
    Call<ApiResponse<AuthResponse>> login(@Body LoginRequest loginRequest);

    @POST("auth/refresh")
    Call<ApiResponse<AuthResponse>> refreshToken(@Query("refreshToken") String refreshToken);

    @GET("auth/me")
    Call<ApiResponse<UserDto>> getCurrentUser();
}
