package com.smarttransit.driver.data.local;

import androidx.lifecycle.LiveData;
import androidx.room.Dao;
import androidx.room.Insert;
import androidx.room.OnConflictStrategy;
import androidx.room.Query;

import java.util.List;

@Dao
public interface GpsLocationDao {

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    long insert(GpsLocationEntity location);

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insertAll(List<GpsLocationEntity> locations);

    @Query("SELECT * FROM gps_locations WHERE synced = 0 ORDER BY created_at ASC LIMIT :limit")
    List<GpsLocationEntity> getUnsyncedLocations(int limit);

    @Query("SELECT COUNT(*) FROM gps_locations WHERE synced = 0")
    int getUnsyncedCount();

    @Query("SELECT COUNT(*) FROM gps_locations WHERE synced = 0")
    LiveData<Integer> getUnsyncedCountLiveData();

    @Query("UPDATE gps_locations SET synced = 1 WHERE id IN (:ids)")
    void markAsSynced(List<Long> ids);

    @Query("DELETE FROM gps_locations WHERE synced = 1 AND created_at < :olderThanTimestamp")
    void deleteOldSynced(long olderThanTimestamp);

    @Query("DELETE FROM gps_locations")
    void deleteAll();
}
