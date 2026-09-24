package com.smarttransit.driver;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import com.smarttransit.driver.data.local.AppDatabase;
import com.smarttransit.driver.util.Constants;
import com.smarttransit.driver.util.SessionManager;

public class SmartTransitApp extends Application {

    private static SmartTransitApp instance;

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;

        // Initialize singletons
        SessionManager.getInstance(this);
        AppDatabase.getInstance(this);

        createNotificationChannels();
    }

    public static SmartTransitApp getInstance() {
        return instance;
    }

    private void createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel serviceChannel = new NotificationChannel(
                    Constants.NOTIFICATION_CHANNEL_ID,
                    Constants.NOTIFICATION_CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_LOW
            );
            serviceChannel.setDescription("Foreground service tracking channel for SmartTransit driver app");

            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(serviceChannel);
            }
        }
    }
}
