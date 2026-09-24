package com.smarttransit.driver.ui.dashboard;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import com.smarttransit.driver.data.repository.GpsRepository;
import com.smarttransit.driver.databinding.ActivityDashboardBinding;
import com.smarttransit.driver.service.GpsTrackingService;
import com.smarttransit.driver.ui.auth.LoginActivity;
import com.smarttransit.driver.util.Constants;
import com.smarttransit.driver.util.SessionManager;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class DashboardActivity extends AppCompatActivity {

    private ActivityDashboardBinding binding;
    private SessionManager sessionManager;
    private GpsRepository gpsRepository;
    private BroadcastReceiver locationBroadcastReceiver;
    private ActivityResultLauncher<String[]> locationPermissionLauncher;

    private double currentLat = 18.5204;
    private double currentLng = 73.8567;
    private double currentSpeed = 0.0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivityDashboardBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        sessionManager = SessionManager.getInstance(this);
        gpsRepository = new GpsRepository(this);

        initPermissionLauncher();
        setupViews();
        setupListeners();
        setupBroadcastReceiver();
        observeGpsData();
    }

    private void initPermissionLauncher() {
        locationPermissionLauncher = registerForActivityResult(
                new ActivityResultContracts.RequestMultiplePermissions(),
                result -> {
                    boolean fineGranted = Boolean.TRUE.equals(result.get(Manifest.permission.ACCESS_FINE_LOCATION));
                    boolean coarseGranted = Boolean.TRUE.equals(result.get(Manifest.permission.ACCESS_COARSE_LOCATION));

                    if (fineGranted || coarseGranted) {
                        checkGpsAndStartService();
                    } else {
                        Toast.makeText(this, "Location permission is required for vehicle telemetry tracking", Toast.LENGTH_LONG).show();
                    }
                }
        );
    }

    private void setupViews() {
        String name = sessionManager.getUserName();
        binding.tvDriverName.setText((name != null && !name.trim().isEmpty()) ? name : "Driver");

        String email = sessionManager.getUserEmail();
        binding.tvDriverEmail.setText((email != null && !email.trim().isEmpty()) ? email : "driver@smarttransit.com");

        Long busId = sessionManager.getAssignedBusId();
        binding.tvAssignedBus.setText(busId != null && busId > 0 ? String.format(Locale.getDefault(), "BUS-%d", busId) : "BUS-101 (Assigned)");

        binding.tvDutyBadge.setText(sessionManager.getDutyStatus());

        updateTrackingUiState(GpsTrackingService.isServiceRunning());
    }

    private void setupListeners() {
        binding.btnToggleTracking.setOnClickListener(v -> {
            if (GpsTrackingService.isServiceRunning()) {
                stopTrackingService();
            } else {
                ensurePermissionsAndStartTracking();
            }
        });

        binding.btnSyncNow.setOnClickListener(v -> {
            binding.btnSyncNow.setEnabled(false);
            binding.btnSyncNow.setText("Syncing...");
            gpsRepository.syncPendingLocations(100, (syncedCount, success) -> {
                runOnUiThread(() -> {
                    binding.btnSyncNow.setEnabled(true);
                    binding.btnSyncNow.setText("Sync Offline Queue Now");
                    if (success) {
                        Toast.makeText(DashboardActivity.this, "Synced " + syncedCount + " offline GPS points", Toast.LENGTH_SHORT).show();
                    } else {
                        Toast.makeText(DashboardActivity.this, "Sync failed: Check network connection", Toast.LENGTH_SHORT).show();
                    }
                });
            });
        });

        binding.btnViewSchedule.setOnClickListener(v -> {
            Intent intent = new Intent(DashboardActivity.this, com.smarttransit.driver.ui.trip.TripScheduleActivity.class);
            startActivity(intent);
        });

        binding.btnToggleTrip.setOnClickListener(v -> {
            Long activeTrip = sessionManager.getActiveTripId();
            if (activeTrip == null) {
                Intent intent = new Intent(DashboardActivity.this, com.smarttransit.driver.ui.trip.TripScheduleActivity.class);
                startActivity(intent);
            } else {
                Intent intent = new Intent(DashboardActivity.this, com.smarttransit.driver.ui.trip.ActiveTripActivity.class);
                intent.putExtra("trip_id", String.valueOf(activeTrip));
                startActivity(intent);
            }
        });

        binding.tvDriverName.setOnClickListener(v -> {
            Intent intent = new Intent(DashboardActivity.this, com.smarttransit.driver.ui.profile.DriverProfileActivity.class);
            startActivity(intent);
        });

        binding.tvDutyBadge.setOnClickListener(v -> {
            Intent intent = new Intent(DashboardActivity.this, com.smarttransit.driver.ui.profile.DriverProfileActivity.class);
            startActivity(intent);
        });

        binding.btnSos.setOnClickListener(v -> {
            com.smarttransit.driver.ui.dialog.EmergencySosDialog dialog =
                    new com.smarttransit.driver.ui.dialog.EmergencySosDialog(
                            DashboardActivity.this,
                            DashboardActivity.this,
                            currentLat,
                            currentLng,
                            currentSpeed
                    );
            dialog.show();
        });

        binding.btnLogout.setOnClickListener(v -> {
            if (GpsTrackingService.isServiceRunning()) {
                stopTrackingService();
            }
            sessionManager.clearSession();
            Toast.makeText(this, "Logged out successfully", Toast.LENGTH_SHORT).show();
            Intent intent = new Intent(DashboardActivity.this, LoginActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(intent);
            finish();
        });
    }

    private void ensurePermissionsAndStartTracking() {
        List<String> permissions = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            permissions.add(Manifest.permission.ACCESS_FINE_LOCATION);
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            permissions.add(Manifest.permission.ACCESS_COARSE_LOCATION);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                permissions.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        }

        if (permissions.isEmpty()) {
            checkGpsAndStartService();
        } else {
            locationPermissionLauncher.launch(permissions.toArray(new String[0]));
        }
    }

    private void checkGpsAndStartService() {
        LocationManager locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        boolean isGpsEnabled = locationManager != null && locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER);

        if (!isGpsEnabled) {
            new AlertDialog.Builder(this)
                    .setTitle("GPS Disabled")
                    .setMessage("High-precision GPS is required for SmartTransit driver telemetry. Please enable Location Services in Settings.")
                    .setPositiveButton("Settings", (dialog, which) -> startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)))
                    .setNegativeButton("Cancel", null)
                    .show();
            return;
        }

        startTrackingService();
    }

    private void startTrackingService() {
        Intent serviceIntent = new Intent(this, GpsTrackingService.class);
        serviceIntent.setAction(Constants.ACTION_START_TRACKING);
        ContextCompat.startForegroundService(this, serviceIntent);
        updateTrackingUiState(true);
        Toast.makeText(this, "GPS Telemetry service active", Toast.LENGTH_SHORT).show();
    }

    private void stopTrackingService() {
        Intent serviceIntent = new Intent(this, GpsTrackingService.class);
        serviceIntent.setAction(Constants.ACTION_STOP_TRACKING);
        startService(serviceIntent);
        updateTrackingUiState(false);
        Toast.makeText(this, "GPS Telemetry service stopped", Toast.LENGTH_SHORT).show();
    }

    private void updateTrackingUiState(boolean isTracking) {
        if (isTracking) {
            binding.tvGpsStatusBadge.setText("STREAMING LIVE");
            binding.tvGpsStatusBadge.setTextColor(Color.parseColor("#15803D"));
            binding.tvGpsStatusBadge.setBackgroundColor(Color.parseColor("#DCFCE7"));
            binding.btnToggleTracking.setText("Stop GPS Tracking");
            binding.btnToggleTracking.setBackgroundColor(Color.parseColor("#DC2626"));
        } else {
            binding.tvGpsStatusBadge.setText("GPS IDLE");
            binding.tvGpsStatusBadge.setTextColor(Color.parseColor("#64748B"));
            binding.tvGpsStatusBadge.setBackgroundColor(Color.parseColor("#F1F5F9"));
            binding.btnToggleTracking.setText("Start GPS Tracking");
            binding.btnToggleTracking.setBackgroundColor(Color.parseColor("#2563EB"));
        }
    }

    @SuppressLint("UnspecifiedRegisterReceiverFlag")
    private void setupBroadcastReceiver() {
        locationBroadcastReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || !Constants.ACTION_LOCATION_BROADCAST.equals(intent.getAction())) return;

                boolean isTracking = intent.getBooleanExtra(Constants.EXTRA_IS_TRACKING, false);
                updateTrackingUiState(isTracking);

                if (intent.hasExtra(Constants.EXTRA_LATITUDE)) {
                    double lat = intent.getDoubleExtra(Constants.EXTRA_LATITUDE, 0.0);
                    double lng = intent.getDoubleExtra(Constants.EXTRA_LONGITUDE, 0.0);
                    double speed = intent.getDoubleExtra(Constants.EXTRA_SPEED, 0.0);
                    double heading = intent.getDoubleExtra(Constants.EXTRA_HEADING, 0.0);
                    float accuracy = intent.getFloatExtra(Constants.EXTRA_ACCURACY, 0.0f);

                    currentLat = lat;
                    currentLng = lng;
                    currentSpeed = speed;

                    binding.tvCurrentCoords.setText(String.format(Locale.getDefault(), "Lat: %.5f, Lng: %.5f", lat, lng));
                    binding.tvCurrentSpeed.setText(String.format(Locale.getDefault(), "%.1f km/h", speed));
                    binding.tvCurrentHeading.setText(formatHeading(heading));
                    binding.tvGpsAccuracy.setText(String.format(Locale.getDefault(), "Acc: ±%.1fm", accuracy));
                }
            }
        };

        IntentFilter filter = new IntentFilter(Constants.ACTION_LOCATION_BROADCAST);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(locationBroadcastReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(locationBroadcastReceiver, filter);
        }
    }

    private String formatHeading(double heading) {
        String[] directions = {"N", "NE", "E", "SE", "S", "SW", "W", "NW"};
        int index = (int) Math.round(((heading % 360) / 45)) % 8;
        return String.format(Locale.getDefault(), "%.0f° %s", heading, directions[index]);
    }

    private void observeGpsData() {
        gpsRepository.getUnsyncedCountLiveData().observe(this, count -> {
            int pending = count != null ? count : 0;
            binding.tvUnsyncedCount.setText(String.format(Locale.getDefault(), "%d pending", pending));
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        updateTrackingUiState(GpsTrackingService.isServiceRunning());
        binding.tvDutyBadge.setText(sessionManager.getDutyStatus());
        if (sessionManager.getActiveTripId() != null) {
            binding.btnToggleTrip.setText("Open Active Trip Journey");
            binding.btnToggleTrip.setBackgroundColor(Color.parseColor("#15803D"));
        } else {
            binding.btnToggleTrip.setText("Start Scheduled Trip");
            binding.btnToggleTrip.setBackgroundColor(Color.parseColor("#2563EB"));
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (locationBroadcastReceiver != null) {
            try {
                unregisterReceiver(locationBroadcastReceiver);
            } catch (IllegalArgumentException ignored) {}
        }
    }
}
