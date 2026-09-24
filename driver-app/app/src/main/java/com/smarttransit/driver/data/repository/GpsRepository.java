package com.smarttransit.driver.data.repository;

import android.content.Context;
import androidx.lifecycle.LiveData;

import com.smarttransit.driver.data.api.ApiClient;
import com.smarttransit.driver.data.api.DriverApiService;
import com.smarttransit.driver.data.local.AppDatabase;
import com.smarttransit.driver.data.local.GpsLocationDao;
import com.smarttransit.driver.data.local.GpsLocationEntity;
import com.smarttransit.driver.data.model.ApiResponse;
import com.smarttransit.driver.data.model.BatchGpsRequest;
import com.smarttransit.driver.data.model.GpsLocationDto;
import com.smarttransit.driver.util.NetworkUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class GpsRepository {

    private final GpsLocationDao gpsLocationDao;
    private final DriverApiService driverApiService;
    private final Context context;
    private final ExecutorService executorService;

    public GpsRepository(Context context) {
        this.context = context.getApplicationContext();
        AppDatabase db = AppDatabase.getInstance(this.context);
        this.gpsLocationDao = db.gpsLocationDao();
        this.driverApiService = ApiClient.getInstance(this.context).getDriverApiService();
        this.executorService = Executors.newSingleThreadExecutor();
    }

    public void saveAndSendLocation(GpsLocationDto dto) {
        executorService.execute(() -> {
            GpsLocationEntity entity = new GpsLocationEntity(
                    dto.getBusId(),
                    dto.getTripId(),
                    dto.getLatitude(),
                    dto.getLongitude(),
                    dto.getSpeed(),
                    dto.getHeading(),
                    dto.getTimestamp()
            );
            long localId = gpsLocationDao.insert(entity);

            // If network is available, attempt immediate push
            if (NetworkUtils.isNetworkAvailable(context)) {
                driverApiService.sendLocation(dto).enqueue(new Callback<ApiResponse<Void>>() {
                    @Override
                    public void onResponse(Call<ApiResponse<Void>> call, Response<ApiResponse<Void>> response) {
                        if (response.isSuccessful()) {
                            executorService.execute(() -> {
                                List<Long> ids = new ArrayList<>();
                                ids.add(localId);
                                gpsLocationDao.markAsSynced(ids);
                            });
                        }
                    }

                    @Override
                    public void onFailure(Call<ApiResponse<Void>> call, Throwable t) {
                        // Remains unsynced in SQLite for periodic batch synchronization
                    }
                });
            }
        });
    }

    public void syncPendingLocations(int batchLimit, SyncCallback callback) {
        executorService.execute(() -> {
            if (!NetworkUtils.isNetworkAvailable(context)) {
                if (callback != null) callback.onComplete(0, false);
                return;
            }

            List<GpsLocationEntity> pending = gpsLocationDao.getUnsyncedLocations(batchLimit);
            if (pending == null || pending.isEmpty()) {
                if (callback != null) callback.onComplete(0, true);
                return;
            }

            List<GpsLocationDto> dtos = new ArrayList<>();
            List<Long> ids = new ArrayList<>();
            for (GpsLocationEntity e : pending) {
                ids.add(e.getId());
                dtos.add(new GpsLocationDto(
                        e.getBusId(),
                        e.getTripId(),
                        e.getLatitude(),
                        e.getLongitude(),
                        e.getSpeed(),
                        e.getHeading(),
                        e.getTimestamp()
                ));
            }

            BatchGpsRequest request = new BatchGpsRequest(dtos);
            driverApiService.sendBatchLocations(request).enqueue(new Callback<ApiResponse<Map<String, Object>>>() {
                @Override
                public void onResponse(Call<ApiResponse<Map<String, Object>>> call, Response<ApiResponse<Map<String, Object>>> response) {
                    if (response.isSuccessful()) {
                        executorService.execute(() -> {
                            gpsLocationDao.markAsSynced(ids);
                            // Purge synced entries older than 24 hours
                            long cutoff = System.currentTimeMillis() - (24 * 60 * 60 * 1000L);
                            gpsLocationDao.deleteOldSynced(cutoff);
                            if (callback != null) callback.onComplete(ids.size(), true);
                        });
                    } else {
                        if (callback != null) callback.onComplete(0, false);
                    }
                }

                @Override
                public void onFailure(Call<ApiResponse<Map<String, Object>>> call, Throwable t) {
                    if (callback != null) callback.onComplete(0, false);
                }
            });
        });
    }

    public LiveData<Integer> getUnsyncedCountLiveData() {
        return gpsLocationDao.getUnsyncedCountLiveData();
    }

    public interface SyncCallback {
        void onComplete(int syncedCount, boolean success);
    }
}
