package com.smarttransit.driver.service.receiver;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import com.smarttransit.driver.data.repository.GpsRepository;
import com.smarttransit.driver.util.NetworkUtils;

public class NetworkChangeReceiver extends BroadcastReceiver {

    private static final String TAG = "NetworkChangeReceiver";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null) return;

        boolean isConnected = NetworkUtils.isNetworkAvailable(context);
        Log.d(TAG, "Network state changed. Connected: " + isConnected);

        if (isConnected) {
            GpsRepository repository = new GpsRepository(context);
            repository.syncPendingLocations(100, (syncedCount, success) -> {
                if (success && syncedCount > 0) {
                    Log.i(TAG, "Network restored: automatically synced " + syncedCount + " offline GPS fixes");
                }
            });
        }
    }
}
