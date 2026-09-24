package com.smarttransit.driver.ui.trip;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.LinearLayoutManager;

import com.smarttransit.driver.data.model.TripDto;
import com.smarttransit.driver.databinding.ActivityTripScheduleBinding;
import com.smarttransit.driver.ui.trip.adapter.TripListAdapter;
import com.smarttransit.driver.util.Resource;
import com.smarttransit.driver.util.SessionManager;

import java.util.List;

public class TripScheduleActivity extends AppCompatActivity {

    private ActivityTripScheduleBinding binding;
    private TripViewModel tripViewModel;
    private TripListAdapter adapter;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivityTripScheduleBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        tripViewModel = new ViewModelProvider(this).get(TripViewModel.class);

        setupToolbar();
        setupRecyclerView();
        observeViewModel();

        loadTrips();
    }

    private void setupToolbar() {
        binding.topAppBar.setNavigationOnClickListener(v -> finish());
    }

    private void setupRecyclerView() {
        adapter = new TripListAdapter(new TripListAdapter.OnTripClickListener() {
            @Override
            public void onTripClick(TripDto trip) {
                openActiveTrip(trip);
            }

            @Override
            public void onStartTripClick(TripDto trip) {
                openActiveTrip(trip);
            }
        });

        binding.rvTrips.setLayoutManager(new LinearLayoutManager(this));
        binding.rvTrips.setAdapter(adapter);

        binding.swipeRefresh.setOnRefreshListener(this::loadTrips);
    }

    private void loadTrips() {
        tripViewModel.loadMyTrips(null);
    }

    private void observeViewModel() {
        tripViewModel.getTripsResult().observe(this, resource -> {
            if (resource == null) return;

            binding.swipeRefresh.setRefreshing(resource.status == Resource.Status.LOADING);

            if (resource.status == Resource.Status.LOADING) {
                if (adapter.getItemCount() == 0) {
                    binding.progressBar.setVisibility(View.VISIBLE);
                }
                binding.tvEmptyState.setVisibility(View.GONE);
            } else if (resource.status == Resource.Status.SUCCESS) {
                binding.progressBar.setVisibility(View.GONE);
                List<TripDto> trips = resource.data;
                if (trips == null || trips.isEmpty()) {
                    binding.tvEmptyState.setVisibility(View.VISIBLE);
                    adapter.setTrips(null);
                } else {
                    binding.tvEmptyState.setVisibility(View.GONE);
                    adapter.setTrips(trips);
                }
            } else if (resource.status == Resource.Status.ERROR) {
                binding.progressBar.setVisibility(View.GONE);
                Toast.makeText(this, resource.message != null ? resource.message : "Error fetching trips", Toast.LENGTH_LONG).show();
            }
        });
    }

    private void openActiveTrip(TripDto trip) {
        Intent intent = new Intent(this, ActiveTripActivity.class);
        intent.putExtra("trip_id", trip.getId());
        intent.putExtra("route_id", trip.getRouteId());
        intent.putExtra("route_number", trip.getRouteNumber());
        intent.putExtra("route_name", trip.getRouteName());
        intent.putExtra("source", trip.getSource());
        intent.putExtra("destination", trip.getDestination());
        intent.putExtra("status", trip.getStatus());
        startActivity(intent);
    }
}
