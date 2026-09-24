package com.smarttransit.driver.ui.trip.adapter;

import android.graphics.Color;
import android.view.LayoutInflater;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.smarttransit.driver.data.model.TripDto;
import com.smarttransit.driver.databinding.ItemTripCardBinding;

import java.util.ArrayList;
import java.util.List;

public class TripListAdapter extends RecyclerView.Adapter<TripListAdapter.TripViewHolder> {

    private final List<TripDto> trips = new ArrayList<>();
    private final OnTripClickListener listener;

    public interface OnTripClickListener {
        void onTripClick(TripDto trip);
        void onStartTripClick(TripDto trip);
    }

    public TripListAdapter(OnTripClickListener listener) {
        this.listener = listener;
    }

    public void setTrips(List<TripDto> newTrips) {
        trips.clear();
        if (newTrips != null) {
            trips.addAll(newTrips);
        }
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public TripViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        ItemTripCardBinding binding = ItemTripCardBinding.inflate(
                LayoutInflater.from(parent.getContext()),
                parent,
                false
        );
        return new TripViewHolder(binding);
    }

    @Override
    public void onBindViewHolder(@NonNull TripViewHolder holder, int position) {
        holder.bind(trips.get(position));
    }

    @Override
    public int getItemCount() {
        return trips.size();
    }

    class TripViewHolder extends RecyclerView.ViewHolder {

        private final ItemTripCardBinding binding;

        TripViewHolder(ItemTripCardBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }

        void bind(TripDto trip) {
            String routeNum = trip.getRouteNumber() != null ? trip.getRouteNumber() : "Line";
            binding.tvRouteBadge.setText(routeNum);
            binding.tvRouteName.setText(trip.getRouteName() != null ? trip.getRouteName() : "Assigned Transit Corridor");

            String origin = trip.getSource() != null ? trip.getSource() : "Origin";
            String dest = trip.getDestination() != null ? trip.getDestination() : "Destination";
            binding.tvOriginDestination.setText(origin + " → " + dest);

            String status = trip.getStatus() != null ? trip.getStatus() : "SCHEDULED";
            binding.tvTripStatus.setText(status);

            if ("IN_PROGRESS".equals(status)) {
                binding.tvTripStatus.setTextColor(Color.parseColor("#15803D"));
                binding.tvTripStatus.setBackgroundColor(Color.parseColor("#DCFCE7"));
                binding.btnTripAction.setText("Resume Trip");
                binding.btnTripAction.setBackgroundColor(Color.parseColor("#15803D"));
            } else if ("COMPLETED".equals(status)) {
                binding.tvTripStatus.setTextColor(Color.parseColor("#64748B"));
                binding.tvTripStatus.setBackgroundColor(Color.parseColor("#F1F5F9"));
                binding.btnTripAction.setText("View Details");
                binding.btnTripAction.setBackgroundColor(Color.parseColor("#64748B"));
            } else {
                binding.tvTripStatus.setTextColor(Color.parseColor("#B45309"));
                binding.tvTripStatus.setBackgroundColor(Color.parseColor("#FEF3C7"));
                binding.btnTripAction.setText("Start Trip");
                binding.btnTripAction.setBackgroundColor(Color.parseColor("#2563EB"));
            }

            String start = trip.getScheduledStartTime() != null ? trip.getScheduledStartTime() : "TBD";
            binding.tvScheduledTime.setText("Scheduled: " + start);

            itemView.setOnClickListener(v -> {
                if (listener != null) listener.onTripClick(trip);
            });

            binding.btnTripAction.setOnClickListener(v -> {
                if (listener != null) listener.onStartTripClick(trip);
            });
        }
    }
}
