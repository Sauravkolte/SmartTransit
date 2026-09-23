package com.smarttransit.driver;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.driver.dto.CreateDriverRequest;
import com.smarttransit.driver.dto.UpdateDriverRequest;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import com.smarttransit.entity.DriverStatus;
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

import java.time.LocalDate;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class DriverManagementIntegrationTest {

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

        LoginRequest loginRequest = new LoginRequest("admin@smarttransit.com", "Admin@123");
        String responseContent = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        adminToken = objectMapper.readTree(responseContent).path("data").path("accessToken").asText();
    }

    @Test
    void testGetDriversPagination() throws Exception {
        mockMvc.perform(get("/api/v1/admin/drivers?page=0&size=5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content").isArray())
                .andExpect(jsonPath("$.data.pageSize").value(5));
    }

    @Test
    void testCompleteDriverLifecycle() throws Exception {
        long timestamp = System.currentTimeMillis();
        String email = "driver_" + timestamp + "@smarttransit.com";
        String phone = "+91" + (1000000000L + (timestamp % 9000000000L));
        String license = "DL-MH-2024-" + (timestamp % 100000);

        // 1. Create Driver via Admin endpoint
        CreateDriverRequest createRequest = new CreateDriverRequest();
        createRequest.setName("Rajesh Kumar");
        createRequest.setEmail(email);
        createRequest.setPassword("Driver@123");
        createRequest.setPhone(phone);
        createRequest.setLicenseNumber(license);
        createRequest.setLicenseExpiry(LocalDate.now().plusYears(5));
        createRequest.setAddress("Shivajinagar Bus Terminal, Pune");
        createRequest.setDateOfBirth(LocalDate.of(1988, 5, 12));
        createRequest.setBloodGroup("B+");
        createRequest.setExperienceYears(9);
        createRequest.setStatus(DriverStatus.AVAILABLE);
        createRequest.setEmergencyContactName("Sunita Kumar");
        createRequest.setEmergencyContactPhone("+919876543210");
        createRequest.setNotes("Experienced heavy vehicle driver");

        String createContent = mockMvc.perform(post("/api/v1/admin/drivers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.name").value("Rajesh Kumar"))
                .andExpect(jsonPath("$.data.licenseNumber").value(license))
                .andExpect(jsonPath("$.data.status").value("AVAILABLE"))
                .andReturn().getResponse().getContentAsString();

        String driverId = objectMapper.readTree(createContent).path("data").path("id").asText();

        // 2. Update Driver Details
        UpdateDriverRequest updateRequest = new UpdateDriverRequest();
        updateRequest.setAddress("Kothrud Depot, Pune");
        updateRequest.setExperienceYears(10);

        mockMvc.perform(put("/api/v1/admin/drivers/" + driverId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.address").value("Kothrud Depot, Pune"))
                .andExpect(jsonPath("$.data.experienceYears").value(10));

        // 3. Update Status to ON_TRIP
        mockMvc.perform(patch("/api/v1/admin/drivers/" + driverId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "ON_TRIP"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ON_TRIP"));

        // 4. Create a bus and assign to driver
        String regNumber = "MH-12-DR-" + (timestamp % 10000);
        String busNumber = "DRV-" + (timestamp % 10000);
        CreateBusRequest createBus = new CreateBusRequest();
        createBus.setRegistrationNumber(regNumber);
        createBus.setBusNumber(busNumber);
        createBus.setBusType(BusType.STANDARD);
        createBus.setCapacity(40);
        createBus.setStatus(BusStatus.ACTIVE);

        String busContent = mockMvc.perform(post("/api/v1/admin/buses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createBus)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        String busId = objectMapper.readTree(busContent).path("data").path("id").asText();

        // Assign Bus
        mockMvc.perform(post("/api/v1/admin/drivers/" + driverId + "/assign-bus")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("busId", busId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.assignedBus.id").value(busId))
                .andExpect(jsonPath("$.data.assignedBus.busNumber").value(busNumber));

        // 5. Driver Mobile App Endpoints
        // Login as Driver
        LoginRequest driverLogin = new LoginRequest(email, "Driver@123");
        String driverLoginContent = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(driverLogin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roles[0]").value("ROLE_DRIVER"))
                .andReturn().getResponse().getContentAsString();

        String driverToken = objectMapper.readTree(driverLoginContent).path("data").path("accessToken").asText();

        // Driver Get Profile
        mockMvc.perform(get("/api/v1/driver/profile")
                        .header("Authorization", "Bearer " + driverToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(driverId))
                .andExpect(jsonPath("$.data.licenseNumber").value(license))
                .andExpect(jsonPath("$.data.assignedBus.id").value(busId));

        // Driver Update Duty Status
        mockMvc.perform(patch("/api/v1/driver/status")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "AVAILABLE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("AVAILABLE"));

        // Driver Update FCM Token
        mockMvc.perform(patch("/api/v1/driver/fcm-token")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fcmToken", "fcm_mock_device_token_abc123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fcmToken").value("fcm_mock_device_token_abc123"));

        // 6. Admin Soft Delete Driver
        mockMvc.perform(delete("/api/v1/admin/drivers/" + driverId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 7. Verify lookup returns 404
        mockMvc.perform(get("/api/v1/admin/drivers/" + driverId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }
}
