package com.smarttransit.alert.dto;

import jakarta.validation.constraints.NotBlank;

public class ResolveAlertRequest {

    @NotBlank(message = "Resolution notes are required")
    private String resolutionNotes;

    public ResolveAlertRequest() {
    }

    public ResolveAlertRequest(String resolutionNotes) {
        this.resolutionNotes = resolutionNotes;
    }

    public String getResolutionNotes() {
        return resolutionNotes;
    }

    public void setResolutionNotes(String resolutionNotes) {
        this.resolutionNotes = resolutionNotes;
    }
}
