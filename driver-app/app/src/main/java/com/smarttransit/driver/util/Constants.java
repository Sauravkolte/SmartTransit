package com.smarttransit.driver.util;

public final class Constants {

    private Constants() {}

    // Android emulator alias for localhost is 10.0.2.2 (or configure custom server URL via SharedPreferences)
    public static final String SERVER_HOST = "10.0.2.2";
    public static final String BASE_URL = "http://" + SERVER_HOST + ":8080/api/v1/";
    public static final long API_TIMEOUT_SECONDS = 15;
    public static final long SPLASH_DELAY_MS = 1500;

    // Service Intent Actions
    public static final String ACTION_START_TRACKING = "com.smarttransit.driver.action.START_TRACKING";
    public static final String ACTION_STOP_TRACKING = "com.smarttransit.driver.action.STOP_TRACKING";
    public static final String ACTION_LOCATION_BROADCAST = "com.smarttransit.driver.action.LOCATION_BROADCAST";

    // Broadcast Extras
    public static final String EXTRA_LATITUDE = "extra_latitude";
    public static final String EXTRA_LONGITUDE = "extra_longitude";
    public static final String EXTRA_SPEED = "extra_speed";
    public static final String EXTRA_HEADING = "extra_heading";
    public static final String EXTRA_ACCURACY = "extra_accuracy";
    public static final String EXTRA_IS_TRACKING = "extra_is_tracking";

    // GPS Telemetry Settings
    public static final long DEFAULT_GPS_INTERVAL_MS = 3000;       // 3 seconds
    public static final long FASTEST_GPS_INTERVAL_MS = 1500;       // 1.5 seconds
    public static final long GPS_INTERVAL_STATIONARY_MS = 15000;   // 15 seconds when idle
    public static final float MOVING_SPEED_THRESHOLD_KMH = 5.0f;   // Speed > 5 km/h counts as moving
    public static final float STATIONARY_SPEED_THRESHOLD_MPS = 0.5f; // Speed < 0.5 m/s (~1.8 km/h) counts as stationary
    public static final float MAX_ACCEPTED_ACCURACY_METERS = 35.0f; // Reject noisy fixes > 35m
    public static final float MIN_DISPLACEMENT_METERS = 1.0f;       // Minimum meters moved
    public static final long BATCH_SYNC_INTERVAL_MS = 30000;       // 30 seconds periodic sync

    // Notification Channel
    public static final String NOTIFICATION_CHANNEL_ID = "smarttransit_driver_gps_channel";
    public static final String NOTIFICATION_CHANNEL_NAME = "Driver GPS Tracking";
    public static final int NOTIFICATION_SERVICE_ID = 1001;

    // Preferences
    public static final String PREF_NAME = "smarttransit_driver_prefs";
    public static final String KEY_ACCESS_TOKEN = "access_token";
    public static final String KEY_REFRESH_TOKEN = "refresh_token";
    public static final String KEY_USER_ID = "user_id";
    public static final String KEY_USER_NAME = "user_name";
    public static final String KEY_USER_EMAIL = "user_email";
    public static final String KEY_DRIVER_ID = "driver_id";
    public static final String KEY_ASSIGNED_BUS_ID = "assigned_bus_id";
    public static final String KEY_ACTIVE_TRIP_ID = "active_trip_id";
}
