package com.smarttransit.driver.service;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import com.smarttransit.driver.R;
import com.smarttransit.driver.data.model.GpsLocationDto;
import com.smarttransit.driver.data.repository.GpsRepository;
import com.smarttransit.driver.service.filter.GpsFilter;
import com.smarttransit.driver.ui.dashboard.DashboardActivity;
import com.smarttransit.driver.util.Constants;
import com.smarttransit.driver.util.SessionManager;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

public class GpsTrackingService extends Service {

    private static final String TAG = "GpsTrackingService";
    private static volatile boolean isRunning = false;

    private FusedLocationProviderClient fusedLocationClient;
    private LocationCallback locationCallback;
    private GpsFilter gpsFilter;
    private GpsRepository gpsRepository;
    private SessionManager sessionManager;
    private PowerManager.WakeLock wakeLock;

    private final Handler batchSyncHandler = new Handler(Looper.getMainLooper());
    private Runnable batchSyncRunnable;

    private double latestLat = 0.0;
    private double latestLng = 0.0;
    private double latestSpeed = 0.0;
    private double latestHeading = 0.0;

    public static boolean isServiceRunning() {
        return isRunning;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        gpsFilter = new GpsFilter();
        gpsRepository = new GpsRepository(this);
        sessionManager = SessionManager.getInstance(this);
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this);

        acquireWakeLock();
        setupLocationCallback();
        setupBatchSyncScheduler();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (Constants.ACTION_STOP_TRACKING.equals(action)) {
                stopTrackingService();
                return START_NOT_STICKY;
            }
        }

        startForegroundTracking();
        return START_STICKY;
    }

    private void startForegroundTracking() {
        if (isRunning) {
            return;
        }

        Notification notification = buildNotification("Initializing high-accuracy GPS tracking...", "Speed: 0.0 km/h");

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(Constants.NOTIFICATION_SERVICE_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        } else {
            startForeground(Constants.NOTIFICATION_SERVICE_ID, notification);
        }

        isRunning = true;
        broadcastServiceStatus(true);
        requestLocationUpdates();
        batchSyncHandler.postDelayed(batchSyncRunnable, Constants.BATCH_SYNC_INTERVAL_MS);

        Log.i(TAG, "GpsTrackingService foreground tracking started.");
    }

    private void stopTrackingService() {
        Log.i(TAG, "Stopping GpsTrackingService foreground tracking.");
        isRunning = false;
        broadcastServiceStatus(false);

        if (fusedLocationClient != null && locationCallback != null) {
            fusedLocationClient.removeLocationUpdates(locationCallback);
        }

        if (batchSyncHandler != null && batchSyncRunnable != null) {
            batchSyncHandler.removeCallbacks(batchSyncRunnable);
        }

        releaseWakeLock();
        stopForeground(true);
        stopSelf();
    }

    @SuppressLint("MissingPermission")
    private void requestLocationUpdates() {
        LocationRequest locationRequest = new LocationRequest.Builder(
                Priority.PRIORITY_HIGH_ACCURACY,
                Constants.DEFAULT_GPS_INTERVAL_MS
        )
                .setMinUpdateIntervalMillis(Constants.FASTEST_GPS_INTERVAL_MS)
                .setMinUpdateDistanceMeters(Constants.MIN_DISPLACEMENT_METERS)
                .setWaitForAccurateLocation(true)
                .build();

        try {
            fusedLocationClient.requestLocationUpdates(locationRequest, locationCallback, Looper.getMainLooper());
        } catch (SecurityException e) {
            Log.e(TAG, "Location permission missing for updates", e);
            stopTrackingService();
        }
    }

    private void setupLocationCallback() {
        locationCallback = new LocationCallback() {
            @Override
            public void onLocationResult(LocationResult locationResult) {
                if (locationResult == null) return;

                for (Location location : locationResult.getLocations()) {
                    processLocation(location);
                }
            }
        };
    }

    private void processLocation(Location rawLocation) {
        GpsFilter.FilteredGpsResult filtered = gpsFilter.filter(rawLocation);
        if (filtered == null) {
            // Noisy fix rejected by filter
            return;
        }

        latestLat = filtered.latitude;
        latestLng = filtered.longitude;
        latestSpeed = filtered.speedKmh;
        latestHeading = filtered.heading;

        Long busId = sessionManager.getAssignedBusId();
        Long tripId = sessionManager.getActiveTripId();

        // ISO-8601 UTC timestamp
        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        sdf.setTimeZone(TimeZone.getTimeZone("UTC"));
        String isoTimestamp = sdf.format(new Date(rawLocation.getTime()));

        GpsLocationDto locationDto = new GpsLocationDto(
                busId != null ? busId : 1L,
                tripId,
                filtered.latitude,
                filtered.longitude,
                filtered.speedKmh,
                filtered.heading,
                isoTimestamp
        );

        // Save locally to SQLite and stream to server if connected
        gpsRepository.saveAndSendLocation(locationDto);

        // Update notification
        updateNotification(
                String.format(Locale.getDefault(), "Lat: %.5f, Lng: %.5f", filtered.latitude, filtered.longitude),
                String.format(Locale.getDefault(), "Speed: %.1f km/h | Heading: %.0f°", filtered.speedKmh, filtered.heading)
        );

        // Broadcast to Dashboard UI
        broadcastLocationUpdate(filtered.latitude, filtered.longitude, filtered.speedKmh, filtered.heading, filtered.accuracy);
    }

    private void setupBatchSyncScheduler() {
        batchSyncRunnable = new Runnable() {
            @Override
            public void run() {
                if (isRunning) {
                    gpsRepository.syncPendingLocations(50, (syncedCount, success) -> {
                        if (success && syncedCount > 0) {
                            Log.d(TAG, "Batch synced " + syncedCount + " offline GPS points successfully");
                        }
                    });
                    batchSyncHandler.postDelayed(this, Constants.BATCH_SYNC_INTERVAL_MS);
                }
            }
        };
    }

    private Notification buildNotification(String contentTitle, String contentText) {
        Intent notificationIntent = new Intent(this, DashboardActivity.class);
        notificationIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                this,
                0,
                notificationIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
        );

        Intent stopIntent = new Intent(this, GpsTrackingService.class);
        stopIntent.setAction(Constants.ACTION_STOP_TRACKING);
        PendingIntent stopPendingIntent = PendingIntent.getService(
                this,
                1,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
        );

        return new NotificationCompat.Builder(this, Constants.NOTIFICATION_CHANNEL_ID)
                .setContentTitle(contentTitle)
                .setContentText(contentText)
                .setSmallIcon(R.drawable.ic_bus)
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .addAction(R.drawable.ic_lock, "Stop Tracking", stopPendingIntent)
                .build();
    }

    private void updateNotification(String title, String text) {
        android.app.NotificationManager manager = (android.app.NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null && isRunning) {
            manager.notify(Constants.NOTIFICATION_SERVICE_ID, buildNotification(title, text));
        }
    }

    private void broadcastLocationUpdate(double lat, double lng, double speed, double heading, float accuracy) {
        Intent intent = new Intent(Constants.ACTION_LOCATION_BROADCAST);
        intent.setPackage(getPackageName());
        intent.putExtra(Constants.EXTRA_LATITUDE, lat);
        intent.putExtra(Constants.EXTRA_LONGITUDE, lng);
        intent.putExtra(Constants.EXTRA_SPEED, speed);
        intent.putExtra(Constants.EXTRA_HEADING, heading);
        intent.putExtra(Constants.EXTRA_ACCURACY, accuracy);
        intent.putExtra(Constants.EXTRA_IS_TRACKING, true);
        sendBroadcast(intent);
    }

    private void broadcastServiceStatus(boolean trackingActive) {
        Intent intent = new Intent(Constants.ACTION_LOCATION_BROADCAST);
        intent.setPackage(getPackageName());
        intent.putExtra(Constants.EXTRA_IS_TRACKING, trackingActive);
        sendBroadcast(intent);
    }

    @SuppressLint("WakelockTimeout")
    private void acquireWakeLock() {
        if (wakeLock == null) {
            PowerManager powerManager = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (powerManager != null) {
                wakeLock = powerManager.newWakeLock(
                        PowerManager.PARTIAL_WAKE_LOCK,
                        "SmartTransit:GpsWakeLock"
                );
                wakeLock.acquire();
            }
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
            wakeLock = null;
        }
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        stopTrackingService();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
