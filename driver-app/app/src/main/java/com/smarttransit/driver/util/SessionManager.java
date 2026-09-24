package com.smarttransit.driver.util;

import android.content.Context;
import android.content.SharedPreferences;

public class SessionManager {

    private static final String PREF_NAME = "SmartTransitDriverSession";
    private static final String KEY_ACCESS_TOKEN = "access_token";
    private static final String KEY_REFRESH_TOKEN = "refresh_token";
    private static final String KEY_USER_ID = "user_id";
    private static final String KEY_USER_EMAIL = "user_email";
    private static final String KEY_USER_NAME = "user_name";
    private static final String KEY_USER_ROLE = "user_role";
    private static final String KEY_DRIVER_ID = "driver_id";
    private static final String KEY_ASSIGNED_BUS_ID = "assigned_bus_id";
    private static final String KEY_ASSIGNED_ROUTE_ID = "assigned_route_id";
    private static final String KEY_ACTIVE_TRIP_ID = "active_trip_id";
    private static final String KEY_DUTY_STATUS = "duty_status"; // ON_DUTY, OFF_DUTY, ON_BREAK

    private static SessionManager instance;
    private final SharedPreferences pref;
    private final SharedPreferences.Editor editor;

    private SessionManager(Context context) {
        pref = context.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
        editor = pref.edit();
    }

    public static synchronized SessionManager getInstance(Context context) {
        if (instance == null) {
            instance = new SessionManager(context);
        }
        return instance;
    }

    public void saveAuthTokens(String accessToken, String refreshToken) {
        editor.putString(KEY_ACCESS_TOKEN, accessToken);
        editor.putString(KEY_REFRESH_TOKEN, refreshToken);
        editor.apply();
    }

    public void saveUserProfile(Long userId, String email, String name, String role) {
        editor.putLong(KEY_USER_ID, userId != null ? userId : -1L);
        editor.putString(KEY_USER_EMAIL, email);
        editor.putString(KEY_USER_NAME, name);
        editor.putString(KEY_USER_ROLE, role);
        editor.apply();
    }

    public void saveDriverDetails(Long driverId, Long assignedBusId, Long assignedRouteId) {
        editor.putLong(KEY_DRIVER_ID, driverId != null ? driverId : -1L);
        editor.putLong(KEY_ASSIGNED_BUS_ID, assignedBusId != null ? assignedBusId : -1L);
        editor.putLong(KEY_ASSIGNED_ROUTE_ID, assignedRouteId != null ? assignedRouteId : -1L);
        editor.apply();
    }

    public void setActiveTripId(Long tripId) {
        if (tripId == null || tripId <= 0) {
            editor.remove(KEY_ACTIVE_TRIP_ID);
        } else {
            editor.putLong(KEY_ACTIVE_TRIP_ID, tripId);
        }
        editor.apply();
    }

    public Long getActiveTripId() {
        long id = pref.getLong(KEY_ACTIVE_TRIP_ID, -1L);
        return id != -1L ? id : null;
    }

    public void setDutyStatus(String status) {
        editor.putString(KEY_DUTY_STATUS, status);
        editor.apply();
    }

    public String getDutyStatus() {
        return pref.getString(KEY_DUTY_STATUS, "OFF_DUTY");
    }

    public String getAccessToken() {
        return pref.getString(KEY_ACCESS_TOKEN, null);
    }

    public String getRefreshToken() {
        return pref.getString(KEY_REFRESH_TOKEN, null);
    }

    public Long getUserId() {
        long id = pref.getLong(KEY_USER_ID, -1L);
        return id != -1L ? id : null;
    }

    public String getUserEmail() {
        return pref.getString(KEY_USER_EMAIL, "");
    }

    public String getUserName() {
        return pref.getString(KEY_USER_NAME, "");
    }

    public Long getDriverId() {
        long id = pref.getLong(KEY_DRIVER_ID, -1L);
        return id != -1L ? id : null;
    }

    public Long getAssignedBusId() {
        long id = pref.getLong(KEY_ASSIGNED_BUS_ID, -1L);
        return id != -1L ? id : null;
    }

    public boolean isLoggedIn() {
        String token = getAccessToken();
        return token != null && !token.trim().isEmpty();
    }

    public void clearSession() {
        editor.clear();
        editor.apply();
    }
}
