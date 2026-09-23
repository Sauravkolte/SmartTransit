package com.smarttransit.bus;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.bus.dto.BusLocationUpdateDto;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.bus.dto.UpdateBusRequest;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import com.smarttransit.entity.FuelType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class BusFleetIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private com.smarttransit.repository.UserRepository userRepository;

    @Autowired
    private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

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
    void testGetBusesPaginationAndPublicDiscovery() throws Exception {
        // Admin paginated list
        mockMvc.perform(get("/api/v1/admin/buses?page=0&size=5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content").isArray())
                .andExpect(jsonPath("$.data.pageSize").value(5));

        // Public active buses discovery
        mockMvc.perform(get("/api/v1/buses/active"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());
    }

    @Test
    void testBusLifecycleManagement() throws Exception {
        long timestamp = System.currentTimeMillis();
        String regNumber = "MH-20-BT-" + (timestamp % 10000);
        String busNumber = "B-" + (timestamp % 10000);

        CreateBusRequest createRequest = new CreateBusRequest();
        createRequest.setRegistrationNumber(regNumber);
        createRequest.setBusNumber(busNumber);
        createRequest.setBusType(BusType.ELECTRIC);
        createRequest.setCapacity(45);
        createRequest.setManufacturer("Tata Motors");
        createRequest.setModel("Ultra EV");
        createRequest.setManufacturingYear(2024);
        createRequest.setFuelType(FuelType.ELECTRIC);
        createRequest.setStatus(BusStatus.INACTIVE);

        // 1. Create Bus
        String createContent = mockMvc.perform(post("/api/v1/admin/buses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.registrationNumber").value(regNumber))
                .andExpect(jsonPath("$.data.busType").value("ELECTRIC"))
                .andReturn().getResponse().getContentAsString();

        String busId = objectMapper.readTree(createContent).path("data").path("id").asText();

        // 2. Update Bus Status to ACTIVE
        mockMvc.perform(patch("/api/v1/admin/buses/" + busId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "ACTIVE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        // 3. Update Bus Live GPS Location
        BusLocationUpdateDto locDto = new BusLocationUpdateDto(
                new BigDecimal("19.8762000"),
                new BigDecimal("75.3433000"),
                new BigDecimal("35.50"),
                new BigDecimal("90.00")
        );

        mockMvc.perform(patch("/api/v1/admin/buses/" + busId + "/location")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(locDto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.currentSpeed").value(35.5));

        // 4. Update Bus Specifications
        UpdateBusRequest updateReq = new UpdateBusRequest();
        updateReq.setCapacity(50);
        updateReq.setManufacturer("Tata Motors Electric");

        mockMvc.perform(put("/api/v1/admin/buses/" + busId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.capacity").value(50));

        // 5. Soft Delete Bus
        mockMvc.perform(delete("/api/v1/admin/buses/" + busId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 6. Verify lookup returns 404
        mockMvc.perform(get("/api/v1/admin/buses/" + busId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }
}
