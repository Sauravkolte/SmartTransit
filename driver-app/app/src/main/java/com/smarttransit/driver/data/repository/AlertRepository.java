package com.smarttransit.driver.data.repository;

import android.content.Context;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;

import com.smarttransit.driver.data.api.AlertApiService;
import com.smarttransit.driver.data.api.ApiClient;
import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.EmergencyAlertRequest;
import com.smarttransit.driver.data.model.EmergencyAlertResponse;
import com.smarttransit.driver.util.Resource;

import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class AlertRepository {

    private final AlertApiService alertApiService;

    public AlertRepository(Context context) {
        this.alertApiService = ApiClient.getInstance(context).getAlertApiService();
    }

    public LiveData<Resource<EmergencyAlertResponse>> sendEmergencyAlert(EmergencyAlertRequest request) {
        MutableLiveData<Resource<EmergencyAlertResponse>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        alertApiService.sendEmergencyAlert(request).enqueue(new Callback<ApiResponse<EmergencyAlertResponse>>() {
            @Override
            public void onResponse(Call<ApiResponse<EmergencyAlertResponse>> call, Response<ApiResponse<EmergencyAlertResponse>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    result.setValue(Resource.success(response.body().getData()));
                } else {
                    String msg = (response.body() != null && response.body().getMessage() != null)
                            ? response.body().getMessage()
                            : "Failed to broadcast emergency SOS";
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<EmergencyAlertResponse>> call, Throwable t) {
                result.setValue(Resource.error("Network failure during SOS dispatch: " + t.getMessage(), null));
            }
        });

        return result;
    }

    public LiveData<Resource<List<EmergencyAlertResponse>>> getMyAlerts() {
        MutableLiveData<Resource<List<EmergencyAlertResponse>>> result = new MutableLiveData<>();
        result.setValue(Resource.loading(null));

        alertApiService.getMyAlerts().enqueue(new Callback<ApiResponse<List<EmergencyAlertResponse>>>() {
            @Override
            public void onResponse(Call<ApiResponse<List<EmergencyAlertResponse>>> call, Response<ApiResponse<List<EmergencyAlertResponse>>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    result.setValue(Resource.success(response.body().getData()));
                } else {
                    String msg = (response.body() != null && response.body().getMessage() != null)
                            ? response.body().getMessage()
                            : "Failed to retrieve alert history";
                    result.setValue(Resource.error(msg, null));
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<List<EmergencyAlertResponse>>> call, Throwable t) {
                result.setValue(Resource.error("Network error: " + t.getMessage(), null));
            }
        });

        return result;
    }
}
