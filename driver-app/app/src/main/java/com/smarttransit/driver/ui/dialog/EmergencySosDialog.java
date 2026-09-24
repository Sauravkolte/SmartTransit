package com.smarttransit.driver.ui.dialog;

import android.app.Dialog;
import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.Window;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.lifecycle.LifecycleOwner;

import com.smarttransit.driver.data.model.EmergencyAlertRequest;
import com.smarttransit.driver.data.repository.AlertRepository;
import com.smarttransit.driver.databinding.DialogEmergencySosBinding;
import com.smarttransit.driver.util.Resource;
import com.smarttransit.driver.util.SessionManager;

public class EmergencySosDialog extends Dialog {

    private final LifecycleOwner lifecycleOwner;
    private final AlertRepository alertRepository;
    private final SessionManager sessionManager;
    private final double currentLat;
    private final double currentLng;
    private final double currentSpeed;

    private DialogEmergencySosBinding binding;

    public EmergencySosDialog(@NonNull Context context, LifecycleOwner lifecycleOwner,
                              double currentLat, double currentLng, double currentSpeed) {
        super(context);
        this.lifecycleOwner = lifecycleOwner;
        this.alertRepository = new AlertRepository(context);
        this.sessionManager = SessionManager.getInstance(context);
        this.currentLat = currentLat;
        this.currentLng = currentLng;
        this.currentSpeed = currentSpeed;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        binding = DialogEmergencySosBinding.inflate(LayoutInflater.from(getContext()));
        setContentView(binding.getRoot());

        if (getWindow() != null) {
            getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        }

        setupListeners();
    }

    private void setupListeners() {
        binding.btnCancelSos.setOnClickListener(v -> dismiss());

        binding.btnTransmitSos.setOnClickListener(v -> {
            String alertType = "BREAKDOWN";
            String severity = "HIGH";

            int checkedId = binding.rgIncidentType.getCheckedRadioButtonId();
            if (checkedId == binding.rbAccident.getId()) {
                alertType = "ACCIDENT";
                severity = "CRITICAL";
            } else if (checkedId == binding.rbMedical.getId()) {
                alertType = "MEDICAL";
                severity = "CRITICAL";
            } else if (checkedId == binding.rbSecurity.getId()) {
                alertType = "SECURITY";
                severity = "CRITICAL";
            } else if (checkedId == binding.rbBlockage.getId()) {
                alertType = "ROUTE_BLOCKAGE";
                severity = "HIGH";
            }

            String notes = binding.etIncidentNotes.getText() != null
                    ? binding.etIncidentNotes.getText().toString().trim()
                    : "";

            Long busId = sessionManager.getAssignedBusId();
            Long tripId = sessionManager.getActiveTripId();

            EmergencyAlertRequest request = new EmergencyAlertRequest(
                    alertType,
                    severity,
                    notes.isEmpty() ? "Driver transmitted emergency SOS panic button" : notes,
                    currentLat,
                    currentLng,
                    currentSpeed,
                    busId != null ? String.valueOf(busId) : null,
                    tripId != null ? String.valueOf(tripId) : null
            );

            binding.btnTransmitSos.setEnabled(false);
            binding.btnTransmitSos.setText("TRANSMITTING...");

            alertRepository.sendEmergencyAlert(request).observe(lifecycleOwner, resource -> {
                if (resource == null) return;

                if (resource.status == Resource.Status.SUCCESS) {
                    Toast.makeText(getContext(), "EMERGENCY BROADCAST CONFIRMED: Dispatchers alerted!", Toast.LENGTH_LONG).show();
                    dismiss();
                } else if (resource.status == Resource.Status.ERROR) {
                    binding.btnTransmitSos.setEnabled(true);
                    binding.btnTransmitSos.setText("TRANSMIT SOS");
                    Toast.makeText(getContext(), resource.message != null ? resource.message : "SOS transmission failed", Toast.LENGTH_LONG).show();
                }
            });
        });
    }
}
