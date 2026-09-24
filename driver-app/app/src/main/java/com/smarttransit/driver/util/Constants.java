package com.smarttransit.driver.util;

public final class Constants {

    private Constants() {}

    // Android emulator alias for localhost is 10.0.2.2
    public static final String BASE_URL = "http://10.0.2.2:8080/api/v1/";

    // GPS Telemetry Settings
    public static final long GPS_INTERVAL_MOVING_MS = 5000;       // 5 seconds when moving
    public static final long GPS_INTERVAL_STATIONARY_MS = 15000;  // 15 seconds when idle
    public static final float MOVING_SPEED_THRESHOLD_KMH = 5.0f;  // Speed > 5 km/h counts as moving

    // Notification Channel
    public static final String NOTIFICATION_CHANNEL_ID = "smarttransit_driver_gps_channel";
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
