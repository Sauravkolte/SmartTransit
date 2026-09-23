package com.smarttransit.analytics;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class AnalyticsAndReportingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;

    @BeforeEach
    void setUp() throws Exception {
        userRepository.findByEmailAndDeletedFalse("admin@smarttransit.com").ifPresent(admin -> {
            admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
            userRepository.save(admin);
        });

        LoginRequest adminLogin = new LoginRequest("admin@smarttransit.com", "Admin@123");
        String adminLoginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adminLogin)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        adminToken = objectMapper.readTree(adminLoginRes).path("data").path("accessToken").asText();
    }

    @Test
    void testSystemDashboardOverview() throws Exception {
        mockMvc.perform(get("/api/v1/admin/analytics/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalBuses").isNumber())
                .andExpect(jsonPath("$.data.fleetUtilizationRate").isNumber())
                .andExpect(jsonPath("$.data.activeRoutes").isNumber())
                .andExpect(jsonPath("$.data.totalStops").isNumber())
                .andExpect(jsonPath("$.data.totalDrivers").isNumber())
                .andExpect(jsonPath("$.data.onTimePerformanceRate").isNumber())
                .andExpect(jsonPath("$.data.passengerSatisfactionScore").isNumber());
    }

    @Test
    void testFleetAnalytics() throws Exception {
        mockMvc.perform(get("/api/v1/admin/analytics/fleet")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalBuses").isNumber())
                .andExpect(jsonPath("$.data.activeBuses").isNumber())
                .andExpect(jsonPath("$.data.fleetUtilizationRate").isNumber())
                .andExpect(jsonPath("$.data.busTypeDistribution").isMap())
                .andExpect(jsonPath("$.data.fuelTypeDistribution").isMap());
    }

    @Test
    void testTripPerformanceAnalytics() throws Exception {
        mockMvc.perform(get("/api/v1/admin/analytics/trips")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalTrips").isNumber())
                .andExpect(jsonPath("$.data.completedTrips").isNumber())
                .andExpect(jsonPath("$.data.onTimePerformanceRate").isNumber())
                .andExpect(jsonPath("$.data.averageDelayMinutes").isNumber())
                .andExpect(jsonPath("$.data.routePerformance").isArray());
    }

    @Test
    void testDriverSafetyAnalytics() throws Exception {
        mockMvc.perform(get("/api/v1/admin/analytics/drivers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalDrivers").isNumber())
                .andExpect(jsonPath("$.data.activeDrivers").isNumber())
                .andExpect(jsonPath("$.data.totalEmergencyAlerts").isNumber())
                .andExpect(jsonPath("$.data.unresolvedEmergencyAlerts").isNumber())
                .andExpect(jsonPath("$.data.averageDriverRating").isNumber());
    }

    @Test
    void testPassengerSatisfactionAnalytics() throws Exception {
        mockMvc.perform(get("/api/v1/admin/analytics/passengers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalPassengers").isNumber())
                .andExpect(jsonPath("$.data.overallAverageRating").isNumber())
                .andExpect(jsonPath("$.data.totalFeedbackReviews").isNumber())
                .andExpect(jsonPath("$.data.ratingDistribution").isMap())
                .andExpect(jsonPath("$.data.topFavorites").isArray());
    }

    @Test
    void testReportExportsCsv() throws Exception {
        // 1. Export Fleet CSV
        mockMvc.perform(get("/api/v1/admin/reports/export/fleet")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("text/csv")))
                .andExpect(header().string("Content-Disposition", containsString("fleet_report.csv")))
                .andExpect(content().string(containsString("Bus ID,Registration Number,Bus Number,Bus Type")));

        // 2. Export Trip CSV
        mockMvc.perform(get("/api/v1/admin/reports/export/trips")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("text/csv")))
                .andExpect(header().string("Content-Disposition", containsString("trips_report.csv")))
                .andExpect(content().string(containsString("Trip ID,Route Number,Route Name,Bus Number")));

        // 3. Export Driver CSV
        mockMvc.perform(get("/api/v1/admin/reports/export/drivers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("text/csv")))
                .andExpect(header().string("Content-Disposition", containsString("drivers_report.csv")))
                .andExpect(content().string(containsString("Driver ID,Driver Name,License Number,Phone")));
    }
}
