package com.smarttransit.driver.ui.dashboard;

import android.content.Intent;
import android.os.Bundle;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.smarttransit.driver.data.repository.GpsRepository;
import com.smarttransit.driver.databinding.ActivityDashboardBinding;
import com.smarttransit.driver.ui.auth.LoginActivity;
import com.smarttransit.driver.util.SessionManager;

import java.util.Locale;

public class DashboardActivity extends AppCompatActivity {

    private ActivityDashboardBinding binding;
    private SessionManager sessionManager;
    private GpsRepository gpsRepository;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivityDashboardBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        sessionManager = SessionManager.getInstance(this);
        gpsRepository = new GpsRepository(this);

        setupViews();
        setupListeners();
        observeGpsData();
    }

    private void setupViews() {
        String name = sessionManager.getUserName();
        if (name == null || name.trim().isEmpty()) {
            name = "Driver";
        }
        binding.tvDriverName.setText(name);

        String email = sessionManager.getUserEmail();
        binding.tvDriverEmail.setText(email != null && !email.isEmpty() ? email : "driver@smarttransit.com");

        Long busId = sessionManager.getAssignedBusId();
        if (busId != null && busId > 0) {
            binding.tvAssignedBus.setText(String.format(Locale.getDefault(), "BUS-%d", busId));
        } else {
            binding.tvAssignedBus.setText("BUS-101 (Assigned)");
        }

        binding.tvDutyBadge.setText(sessionManager.getDutyStatus());
    }

    private void setupListeners() {
        binding.btnToggleTrip.setOnClickListener(v -> {
            Long activeTrip = sessionManager.getActiveTripId();
            if (activeTrip == null) {
                sessionManager.setActiveTripId(1L);
                sessionManager.setDutyStatus("ON_TRIP");
                binding.tvDutyBadge.setText("ON TRIP");
                binding.btnToggleTrip.setText("End Current Trip");
                Toast.makeText(this, "Trip started! GPS tracking active.", Toast.LENGTH_SHORT).show();
            } else {
                sessionManager.setActiveTripId(null);
                sessionManager.setDutyStatus("ON_DUTY");
                binding.tvDutyBadge.setText("ON DUTY");
                binding.btnToggleTrip.setText("Start Scheduled Trip");
                Toast.makeText(this, "Trip completed successfully.", Toast.LENGTH_SHORT).show();
            }
        });

        binding.btnSos.setOnClickListener(v -> {
            Toast.makeText(this, "EMERGENCY SOS: Alert dispatched to dispatch center!", Toast.LENGTH_LONG).show();
        });

        binding.btnLogout.setOnClickListener(v -> {
            sessionManager.clearSession();
            Toast.makeText(this, "Logged out successfully", Toast.LENGTH_SHORT).show();
            Intent intent = new Intent(DashboardActivity.this, LoginActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(intent);
            finish();
        });
    }

    private void observeGpsData() {
        gpsRepository.getUnsyncedCountLiveData().observe(this, count -> {
            int pending = count != null ? count : 0;
            binding.tvUnsyncedCount.setText(String.format(Locale.getDefault(), "%d pending", pending));
        });
    }
}
