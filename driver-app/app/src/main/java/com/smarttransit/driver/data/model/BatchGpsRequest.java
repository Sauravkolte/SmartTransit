package com.smarttransit.driver.data.model;

import com.google.gson.annotations.SerializedName;
import java.util.List;

public class BatchGpsRequest {

    @SerializedName("locations")
    private List<GpsLocationDto> locations;

    public BatchGpsRequest() {}

    public BatchGpsRequest(List<GpsLocationDto> locations) {
        this.locations = locations;
    }

    public List<GpsLocationDto> getLocations() {
        return locations;
    }

    public void setLocations(List<GpsLocationDto> locations) {
        this.locations = locations;
    }
}
