package com.smarttransit.driver.data.repository;

import android.content.Context;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;

import com.smarttransit.driver.data.api.ApiClient;
import com.smarttransit.driver.data.api.AuthApiService;
import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.AuthResponse;
import com.smarttransit.driver.data.model.LoginRequest;
import com.smarttransit.driver.util.Resource;
import com.smarttransit.driver.util.SessionManager;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class AuthRepository {

    private final AuthApiService authApiService;
    private final SessionManager sessionManager;

    public AuthRepository(Context context) {
        this.authApiService = ApiClient.getInstance(context).getAuthApiService();
        this.sessionManager = SessionManager.getInstance(context);
    }

    public LiveData<Resource<AuthResponse>> login(String email, String password) {
        MutableLiveData<Resource<AuthResponse>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        LoginRequest request = new LoginRequest(email, password);
        authApiService.login(request).enqueue(new Callback<ApiResponse<AuthResponse>>() {
            @Override
            public void onResponse(Call<ApiResponse<AuthResponse>> call, Response<ApiResponse<AuthResponse>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    AuthResponse authResponse = response.body().getData();
                    if (authResponse != null) {
                        sessionManager.saveAuthTokens(authResponse.getAccessToken(), authResponse.getRefreshToken());
                        if (authResponse.getUser() != null) {
                            sessionManager.saveUserProfile(
                                    authResponse.getUser().getId(),
                                    authResponse.getUser().getEmail(),
                                    authResponse.getUser().getName(),
                                    authResponse.getUser().getRole()
                            );
                        }
                        result.setValue(Resource.success(authResponse));
                    } else {
                        result.setValue(Resource.error("Empty authentication response from server", null));
                    }
                } else {
                    String msg = "Login failed: Invalid credentials or server error";
                    if (response.body() != null && response.body().getMessage() != null) {
                        msg = response.body().getMessage();
                    }
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<AuthResponse>> call, Throwable t) {
                result.setValue(Resource.error("Network error: " + t.getMessage(), null));
            }
        });

        return result;
    }

    public void logout() {
        sessionManager.clearSession();
    }

    public boolean isLoggedIn() {
        return sessionManager.isLoggedIn();
    }
}
