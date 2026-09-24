package com.smarttransit.driver.ui.trip.adapter;

import android.graphics.Color;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.smarttransit.driver.data.model.RouteStopDto;
import com.smarttransit.driver.databinding.ItemStopTimelineBinding;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class StopTimelineAdapter extends RecyclerView.Adapter<StopTimelineAdapter.StopViewHolder> {

    private final List<RouteStopDto> stops = new ArrayList<>();

    public void setStops(List<RouteStopDto> newStops) {
        stops.clear();
        if (newStops != null) {
            stops.addAll(newStops);
        }
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public StopViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        ItemStopTimelineBinding binding = ItemStopTimelineBinding.inflate(
                LayoutInflater.from(parent.getContext()),
                parent,
                false
        );
        return new StopViewHolder(binding);
    }

    @Override
    public void onBindViewHolder(@NonNull StopViewHolder holder, int position) {
        boolean isLast = position == stops.size() - 1;
        holder.bind(stops.get(position), isLast);
    }

    @Override
    public int getItemCount() {
        return stops.size();
    }

    static class StopViewHolder extends RecyclerView.ViewHolder {

        private final ItemStopTimelineBinding binding;

        StopViewHolder(ItemStopTimelineBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }

        void bind(RouteStopDto stop, boolean isLast) {
            binding.tvStopName.setText(stop.getStopName() != null ? stop.getStopName() : "Station");
            binding.tvStopDetails.setText(String.format(
                    Locale.getDefault(),
                    "Stop #%d • %.1f km • %d mins",
                    stop.getSequenceNumber(),
                    stop.getDistanceFromStartKm(),
                    stop.getEstimatedTimeFromStartMin()
            ));

            binding.timelineLine.setVisibility(isLast ? View.INVISIBLE : View.VISIBLE);

            if (stop.isVisited()) {
                binding.timelineDot.setBackgroundColor(Color.parseColor("#15803D"));
                binding.tvStopStatus.setText("ARRIVED");
                binding.tvStopStatus.setTextColor(Color.parseColor("#15803D"));
                binding.tvStopStatus.setBackgroundColor(Color.parseColor("#DCFCE7"));
            } else if (stop.isCurrent()) {
                binding.timelineDot.setBackgroundColor(Color.parseColor("#2563EB"));
                binding.tvStopStatus.setText("NEXT STOP");
                binding.tvStopStatus.setTextColor(Color.parseColor("#1D4ED8"));
                binding.tvStopStatus.setBackgroundColor(Color.parseColor("#DBEAFE"));
            } else {
                binding.timelineDot.setBackgroundColor(Color.parseColor("#CBD5E1"));
                binding.tvStopStatus.setText("PENDING");
                binding.tvStopStatus.setTextColor(Color.parseColor("#64748B"));
                binding.tvStopStatus.setBackgroundColor(Color.parseColor("#F1F5F9"));
            }
        }
    }
}
