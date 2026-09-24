package com.smarttransit.driver.ui.profile;

import android.os.Bundle;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.smarttransit.driver.data.api.ApiClient;
import com.smarttransit.driver.data.api.DriverApiService;
import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.DriverProfileResponse;
import com.smarttransit.driver.databinding.ActivityDriverProfileBinding;
import com.smarttransit.driver.util.SessionManager;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class DriverProfileActivity extends AppCompatActivity {

    private ActivityDriverProfileBinding binding;
    private SessionManager sessionManager;
    private DriverApiService driverApiService;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivityDriverProfileBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        sessionManager = SessionManager.getInstance(this);
        driverApiService = ApiClient.getInstance(this).getDriverApiService();

        setupToolbar();
        populateInitialData();
        setupListeners();
        fetchRemoteProfile();
    }

    private void setupToolbar() {
        binding.topAppBar.setNavigationOnClickListener(v -> finish());
    }

    private void populateInitialData() {
        String name = sessionManager.getUserName();
        binding.tvProfileName.setText(name != null && !name.isEmpty() ? name : "Driver");

        String email = sessionManager.getUserEmail();
        binding.tvProfileEmail.setText(email != null && !email.isEmpty() ? email : "driver@smarttransit.com");

        String status = sessionManager.getDutyStatus();
        if ("ON_BREAK".equalsIgnoreCase(status)) {
            binding.rbOnBreak.setChecked(true);
        } else if ("OFF_DUTY".equalsIgnoreCase(status)) {
            binding.rbOffDuty.setChecked(true);
        } else {
            binding.rbOnDuty.setChecked(true);
        }
    }

    private void setupListeners() {
        binding.btnUpdateDutyStatus.setOnClickListener(v -> {
            String selectedStatus = "AVAILABLE";
            String displayStatus = "ON_DUTY";

            if (binding.rbOnBreak.isChecked()) {
                selectedStatus = "ON_LEAVE";
                displayStatus = "ON_BREAK";
            } else if (binding.rbOffDuty.isChecked()) {
                selectedStatus = "SUSPENDED";
                displayStatus = "OFF_DUTY";
            }

            final String finalDisplayStatus = displayStatus;
            binding.btnUpdateDutyStatus.setEnabled(false);
            binding.btnUpdateDutyStatus.setText("Updating...");

            Map<String, String> body = new HashMap<>();
            body.put("status", selectedStatus);

            driverApiService.updateDutyStatus(body).enqueue(new Callback<ApiResponse<DriverProfileResponse>>() {
                @Override
                public void onResponse(Call<ApiResponse<DriverProfileResponse>> call, Response<ApiResponse<DriverProfileResponse>> response) {
                    binding.btnUpdateDutyStatus.setEnabled(true);
                    binding.btnUpdateDutyStatus.setText("Update Duty Status");

                    sessionManager.setDutyStatus(finalDisplayStatus);
                    Toast.makeText(DriverProfileActivity.this, "Shift duty status updated to " + finalDisplayStatus, Toast.LENGTH_SHORT).show();
                }

                @Override
                public void onFailure(Call<ApiResponse<DriverProfileResponse>> call, Throwable t) {
                    binding.btnUpdateDutyStatus.setEnabled(true);
                    binding.btnUpdateDutyStatus.setText("Update Duty Status");
                    sessionManager.setDutyStatus(finalDisplayStatus);
                    Toast.makeText(DriverProfileActivity.this, "Status saved locally", Toast.LENGTH_SHORT).show();
                }
            });
        });
    }

    private void fetchRemoteProfile() {
        driverApiService.getProfile().enqueue(new Callback<ApiResponse<DriverProfileResponse>>() {
            @Override
            public void onResponse(Call<ApiResponse<DriverProfileResponse>> call, Response<ApiResponse<DriverProfileResponse>> response) {
                if (response.isSuccessful() && response.body() != null && response.body().getData() != null) {
                    DriverProfileResponse profile = response.body().getData();
                    if (profile.getLicenseNumber() != null) {
                        binding.tvLicenseNumber.setText("License: " + profile.getLicenseNumber());
                    }
                    if (profile.getRating() != null) {
                        binding.tvProfileRating.setText(String.format(Locale.getDefault(), "%.1f ★", profile.getRating()));
                    }
                    if (profile.getTotalTripsCompleted() != null) {
                        binding.tvProfileTrips.setText(String.valueOf(profile.getTotalTripsCompleted()));
                    }
                }
            }

            @Override
            public void onFailure(Call<ApiResponse<DriverProfileResponse>> call, Throwable t) {
                // Fallback to cached default
            }
        });
    }
}
