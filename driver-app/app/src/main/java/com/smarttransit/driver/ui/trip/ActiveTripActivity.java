package com.smarttransit.driver.ui.trip;

import android.os.Bundle;
import android.view.View;
import android.widget.Toast;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.LinearLayoutManager;

import com.smarttransit.driver.data.model.RouteDetailDto;
import com.smarttransit.driver.data.model.RouteStopDto;
import com.smarttransit.driver.databinding.ActivityActiveTripBinding;
import com.smarttransit.driver.ui.trip.adapter.StopTimelineAdapter;
import com.smarttransit.driver.util.Resource;
import com.smarttransit.driver.util.SessionManager;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class ActiveTripActivity extends AppCompatActivity {

    private ActivityActiveTripBinding binding;
    private TripViewModel tripViewModel;
    private StopTimelineAdapter timelineAdapter;

    private String tripId;
    private String routeId;
    private String routeNumber;
    private String routeName;
    private String source;
    private String destination;
    private String tripStatus = "IN_PROGRESS";

    private final List<RouteStopDto> routeStops = new ArrayList<>();
    private boolean isPaused = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivityActiveTripBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        tripViewModel = new ViewModelProvider(this).get(TripViewModel.class);

        parseIntentExtras();
        setupToolbar();
        setupRecyclerView();
        setupListeners();
        observeViewModel();

        loadItinerary();
    }

    private void parseIntentExtras() {
        tripId = getIntent().getStringExtra("trip_id");
        routeId = getIntent().getStringExtra("route_id");
        routeNumber = getIntent().getStringExtra("route_number");
        routeName = getIntent().getStringExtra("route_name");
        source = getIntent().getStringExtra("source");
        destination = getIntent().getStringExtra("destination");
        String s = getIntent().getStringExtra("status");
        if (s != null && !s.isEmpty()) {
            tripStatus = s;
        }

        binding.tvActiveRouteBadge.setText(routeNumber != null ? routeNumber : "Route");
        binding.tvActiveRouteName.setText(routeName != null ? routeName : "Active Journey");
        binding.tvActiveOriginDest.setText(String.format("%s → %s", source != null ? source : "Start", destination != null ? destination : "End"));
        binding.tvActiveTripStatus.setText(tripStatus);

        SessionManager.getInstance(this).setDutyStatus("ON_TRIP");
    }

    private void setupToolbar() {
        binding.topAppBar.setNavigationOnClickListener(v -> finish());
    }

    private void setupRecyclerView() {
        timelineAdapter = new StopTimelineAdapter();
        binding.rvStopTimeline.setLayoutManager(new LinearLayoutManager(this));
        binding.rvStopTimeline.setAdapter(timelineAdapter);
    }

    private void setupListeners() {
        binding.btnPassengerPlus.setOnClickListener(v -> tripViewModel.incrementPassengerCount(1));
        binding.btnPassengerMinus.setOnClickListener(v -> tripViewModel.incrementPassengerCount(-1));

        binding.btnArriveStop.setOnClickListener(v -> handleStopArrival());
        binding.btnDepartStop.setOnClickListener(v -> handleStopDeparture());

        binding.btnPauseResumeTrip.setOnClickListener(v -> {
            if (tripId == null) return;
            if (isPaused) {
                tripViewModel.resumeTrip(tripId);
            } else {
                tripViewModel.pauseTrip(tripId, "Driver rest / traffic pause");
            }
        });

        binding.btnCompleteTrip.setOnClickListener(v -> {
            new AlertDialog.Builder(this)
                    .setTitle("Complete Journey")
                    .setMessage("Are you sure you want to mark this trip as completed?")
                    .setPositiveButton("Complete", (dialog, which) -> {
                        if (tripId != null) {
                            tripViewModel.completeTrip(tripId, 15.0);
                        } else {
                            Toast.makeText(this, "Trip completed", Toast.LENGTH_SHORT).show();
                            finish();
                        }
                    })
                    .setNegativeButton("Cancel", null)
                    .show();
        });
    }

    private void loadItinerary() {
        if (routeId != null) {
            tripViewModel.loadRouteDetails(routeId);
        } else {
            // Setup demo stops for visualization if routeId not passed
            populateFallbackStops();
        }
    }

    private void populateFallbackStops() {
        routeStops.clear();
        for (int i = 1; i <= 6; i++) {
            RouteStopDto stop = new RouteStopDto();
            stop.setStopName("Station " + i + " Plaza");
            stop.setSequenceNumber(i);
            stop.setDistanceFromStartKm(i * 2.5);
            stop.setEstimatedTimeFromStartMin(i * 5);
            if (i == 1) {
                stop.setCurrent(true);
            }
            routeStops.add(stop);
        }
        timelineAdapter.setStops(routeStops);
        updateTargetStopUi(0);
    }

    private void observeViewModel() {
        tripViewModel.getRouteDetailsResult().observe(this, resource -> {
            if (resource == null) return;

            if (resource.status == Resource.Status.SUCCESS && resource.data != null) {
                RouteDetailDto detail = resource.data;
                if (detail.getStops() != null && !detail.getStops().isEmpty()) {
                    routeStops.clear();
                    routeStops.addAll(detail.getStops());
                    routeStops.get(0).setCurrent(true);
                    timelineAdapter.setStops(routeStops);
                    updateTargetStopUi(0);
                }
            } else if (resource.status == Resource.Status.ERROR) {
                populateFallbackStops();
            }
        });

        tripViewModel.getPassengerCount().observe(this, count -> {
            binding.tvPassengerCount.setText(String.valueOf(count != null ? count : 0));
        });

        tripViewModel.getCurrentStopIndex().observe(this, this::updateTargetStopUi);

        tripViewModel.getTripActionResult().observe(this, resource -> {
            if (resource == null) return;

            if (resource.status == Resource.Status.SUCCESS) {
                if (isPaused) {
                    isPaused = false;
                    binding.btnPauseResumeTrip.setText("Pause Trip");
                    binding.tvActiveTripStatus.setText("IN PROGRESS");
                    Toast.makeText(this, "Journey resumed", Toast.LENGTH_SHORT).show();
                } else if ("ON_BREAK".equals(SessionManager.getInstance(this).getDutyStatus())) {
                    isPaused = true;
                    binding.btnPauseResumeTrip.setText("Resume Trip");
                    binding.tvActiveTripStatus.setText("PAUSED");
                    Toast.makeText(this, "Journey paused", Toast.LENGTH_SHORT).show();
                } else {
                    Toast.makeText(this, "Trip action executed successfully", Toast.LENGTH_SHORT).show();
                    finish();
                }
            } else if (resource.status == Resource.Status.ERROR) {
                Toast.makeText(this, resource.message != null ? resource.message : "Action failed", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void handleStopArrival() {
        int idx = tripViewModel.getCurrentStopIndex().getValue() != null ? tripViewModel.getCurrentStopIndex().getValue() : 0;
        if (idx < routeStops.size()) {
            RouteStopDto stop = routeStops.get(idx);
            stop.setVisited(true);
            timelineAdapter.notifyItemChanged(idx);
            binding.btnArriveStop.setEnabled(false);
            binding.btnDepartStop.setEnabled(true);
            Toast.makeText(this, "Arrived at " + stop.getStopName(), Toast.LENGTH_SHORT).show();
        }
    }

    private void handleStopDeparture() {
        tripViewModel.advanceStop(routeStops);
        timelineAdapter.notifyDataSetChanged();
        binding.btnArriveStop.setEnabled(true);
        binding.btnDepartStop.setEnabled(false);
    }

    private void updateTargetStopUi(int currentIdx) {
        if (routeStops.isEmpty()) return;

        if (currentIdx < routeStops.size()) {
            RouteStopDto target = routeStops.get(currentIdx);
            binding.tvTargetStopName.setText(String.format(Locale.getDefault(), "Stop %d: %s", target.getSequenceNumber(), target.getStopName()));
            binding.tvTargetStopMetrics.setText(String.format(Locale.getDefault(), "Dist: %.1f km • Est: %d mins", target.getDistanceFromStartKm(), target.getEstimatedTimeFromStartMin()));

            int progressPercent = (int) (((float) currentIdx / routeStops.size()) * 100);
            binding.pbTripProgress.setProgress(progressPercent);
        } else {
            binding.tvTargetStopName.setText("Destination Terminus Reached");
            binding.tvTargetStopMetrics.setText("All schedule stops completed. Please complete trip.");
            binding.pbTripProgress.setProgress(100);
            binding.btnArriveStop.setEnabled(false);
            binding.btnDepartStop.setEnabled(false);
        }
    }
}
