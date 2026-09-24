package com.smarttransit.driver.service.filter;

import android.location.Location;
import com.smarttransit.driver.util.Constants;

public class GpsFilter {

    private Location lastValidLocation;
    private float smoothedLatitude;
    private float smoothedLongitude;
    private float lastHeading = 0.0f;
    private boolean isInitialized = false;

    // Smoothing factor for exponential moving average (0.0 to 1.0)
    // Higher = more responsive to new data, lower = smoother
    private static final float ALPHA = 0.75f;

    public static class FilteredGpsResult {
        public final double latitude;
        public final double longitude;
        public final double speedKmh;
        public final double heading;
        public final float accuracy;
        public final boolean isStationary;

        public FilteredGpsResult(double latitude, double longitude, double speedKmh, double heading, float accuracy, boolean isStationary) {
            this.latitude = latitude;
            this.longitude = longitude;
            this.speedKmh = speedKmh;
            this.heading = heading;
            this.accuracy = accuracy;
            this.isStationary = isStationary;
        }
    }

    public synchronized FilteredGpsResult filter(Location rawLocation) {
        if (rawLocation == null) {
            return null;
        }

        // 1. Accuracy Check: reject wildly inaccurate satellite bounces
        float accuracy = rawLocation.getAccuracy();
        if (rawLocation.hasAccuracy() && accuracy > Constants.MAX_ACCEPTED_ACCURACY_METERS) {
            return null; // Reject noisy fix
        }

        double rawLat = rawLocation.getLatitude();
        double rawLng = rawLocation.getLongitude();

        // 2. Exponential Moving Average smoothing
        if (!isInitialized) {
            smoothedLatitude = (float) rawLat;
            smoothedLongitude = (float) rawLng;
            isInitialized = true;
        } else {
            smoothedLatitude = ALPHA * (float) rawLat + (1 - ALPHA) * smoothedLatitude;
            smoothedLongitude = ALPHA * (float) rawLng + (1 - ALPHA) * smoothedLongitude;
        }

        // 3. Speed calculation & stationary clamping
        float speedMps = rawLocation.hasSpeed() ? rawLocation.getSpeed() : 0.0f;
        boolean stationary = false;

        // If speed is below threshold (e.g. < 0.5 m/s or ~1.8 km/h), treat as stationary
        if (speedMps < Constants.STATIONARY_SPEED_THRESHOLD_MPS) {
            speedMps = 0.0f;
            stationary = true;
        }

        double speedKmh = speedMps * 3.6;

        // 4. Heading / Bearing calculation
        float heading = lastHeading;
        if (!stationary) {
            if (rawLocation.hasBearing() && rawLocation.getBearing() > 0.0f) {
                heading = rawLocation.getBearing();
            } else if (lastValidLocation != null) {
                float calculatedBearing = lastValidLocation.bearingTo(rawLocation);
                if (calculatedBearing < 0) {
                    calculatedBearing += 360;
                }
                heading = calculatedBearing;
            }
            lastHeading = heading;
        }

        lastValidLocation = new Location(rawLocation);

        return new FilteredGpsResult(
                smoothedLatitude,
                smoothedLongitude,
                speedKmh,
                heading,
                accuracy,
                stationary
        );
    }

    public synchronized void reset() {
        lastValidLocation = null;
        isInitialized = false;
        lastHeading = 0.0f;
    }
}
