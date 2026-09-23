package com.smarttransit.route;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.entity.RouteStatus;
import com.smarttransit.entity.StopStatus;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.route.dto.CreateRouteRequest;
import com.smarttransit.route.dto.RouteStopInputDto;
import com.smarttransit.route.dto.UpdateRouteRequest;
import com.smarttransit.stop.dto.CreateStopRequest;
import com.smarttransit.stop.dto.UpdateStopRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class RouteStopIntegrationTest {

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
    void testStopLifecycleAndPublicDiscovery() throws Exception {
        long timestamp = System.currentTimeMillis();
        String code1 = "SWG-" + (timestamp % 10000);
        String code2 = "SHV-" + (timestamp % 10000);

        // 1. Admin creates Stop 1 (Swargate)
        CreateStopRequest stopReq1 = new CreateStopRequest();
        stopReq1.setStopName("Swargate Bus Station");
        stopReq1.setStopCode(code1);
        stopReq1.setLatitude(new BigDecimal("18.5018000"));
        stopReq1.setLongitude(new BigDecimal("73.8636000"));
        stopReq1.setAddress("Swargate Chowk, Pune");
        stopReq1.setLandmark("Near Swargate Flyover");
        stopReq1.setStatus(StopStatus.ACTIVE);

        String stop1Content = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopReq1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.stopName").value("Swargate Bus Station"))
                .andExpect(jsonPath("$.data.stopCode").value(code1))
                .andReturn().getResponse().getContentAsString();

        String stop1Id = objectMapper.readTree(stop1Content).path("data").path("id").asText();

        // 2. Admin creates Stop 2 (Shivajinagar)
        CreateStopRequest stopReq2 = new CreateStopRequest();
        stopReq2.setStopName("Shivajinagar Station");
        stopReq2.setStopCode(code2);
        stopReq2.setLatitude(new BigDecimal("18.5314000"));
        stopReq2.setLongitude(new BigDecimal("73.8446000"));
        stopReq2.setAddress("Shivajinagar, Pune");
        stopReq2.setStatus(StopStatus.ACTIVE);

        String stop2Content = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopReq2)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        String stop2Id = objectMapper.readTree(stop2Content).path("data").path("id").asText();

        // 3. Admin updates Stop 1
        UpdateStopRequest updateReq = new UpdateStopRequest();
        updateReq.setLandmark("Near Swargate Metro Station Gate 2");
        mockMvc.perform(put("/api/v1/admin/stops/" + stop1Id)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.landmark").value("Near Swargate Metro Station Gate 2"));

        // 4. Public endpoint: list active stops
        mockMvc.perform(get("/api/v1/stops/active"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());

        // 5. Public endpoint: get nearby stops (lat: 18.5018, lon: 73.8636 within 2km)
        mockMvc.perform(get("/api/v1/stops/nearby?lat=18.5018&lon=73.8636&radiusKm=2.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());

        // 6. Admin soft deletes Stop 2
        mockMvc.perform(delete("/api/v1/admin/stops/" + stop2Id)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 7. Verify Stop 2 returns 404
        mockMvc.perform(get("/api/v1/admin/stops/" + stop2Id)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void testRouteLifecycleWithStopsAndPublicEndpoints() throws Exception {
        long timestamp = System.currentTimeMillis();

        // 1. Create 3 stops for our test route
        CreateStopRequest stopA = new CreateStopRequest();
        stopA.setStopName("Katraj Terminal " + timestamp);
        stopA.setStopCode("KTJ-" + (timestamp % 10000));
        stopA.setLatitude(new BigDecimal("18.4480000"));
        stopA.setLongitude(new BigDecimal("73.8580000"));
        String stopAContent = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopA)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String stopAId = objectMapper.readTree(stopAContent).path("data").path("id").asText();

        CreateStopRequest stopB = new CreateStopRequest();
        stopB.setStopName("Padmavati " + timestamp);
        stopB.setStopCode("PDV-" + (timestamp % 10000));
        stopB.setLatitude(new BigDecimal("18.4800000"));
        stopB.setLongitude(new BigDecimal("73.8600000"));
        String stopBContent = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopB)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String stopBId = objectMapper.readTree(stopBContent).path("data").path("id").asText();

        CreateStopRequest stopC = new CreateStopRequest();
        stopC.setStopName("Pune Station " + timestamp);
        stopC.setStopCode("PUN-" + (timestamp % 10000));
        stopC.setLatitude(new BigDecimal("18.5284000"));
        stopC.setLongitude(new BigDecimal("73.8740000"));
        String stopCContent = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopC)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String stopCId = objectMapper.readTree(stopCContent).path("data").path("id").asText();

        // 2. Admin creates Route with the 3 ordered stops
        String routeNumber = "RT-" + (timestamp % 10000);
        CreateRouteRequest createRoute = new CreateRouteRequest();
        createRoute.setRouteNumber(routeNumber);
        createRoute.setRouteName("Katraj to Pune Station Express");
        createRoute.setSource("Katraj Terminal");
        createRoute.setDestination("Pune Railway Station");
        createRoute.setDescription("High frequency BRT corridor route");
        createRoute.setDistanceKm(new BigDecimal("15.20"));
        createRoute.setEstimatedDurationMinutes(50);
        createRoute.setStatus(RouteStatus.ACTIVE);
        createRoute.setColorCode("#2563EB");

        RouteStopInputDto rStop1 = new RouteStopInputDto(java.util.UUID.fromString(stopAId), 1, new BigDecimal("0.00"), 0);
        RouteStopInputDto rStop2 = new RouteStopInputDto(java.util.UUID.fromString(stopBId), 2, new BigDecimal("5.50"), 18);
        RouteStopInputDto rStop3 = new RouteStopInputDto(java.util.UUID.fromString(stopCId), 3, new BigDecimal("15.20"), 50);
        createRoute.setStops(List.of(rStop1, rStop2, rStop3));

        String routeContent = mockMvc.perform(post("/api/v1/admin/routes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRoute)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.routeNumber").value(routeNumber))
                .andExpect(jsonPath("$.data.stops").isArray())
                .andExpect(jsonPath("$.data.stops.length()").value(3))
                .andReturn().getResponse().getContentAsString();

        String routeId = objectMapper.readTree(routeContent).path("data").path("id").asText();

        // 3. Admin updates Route details
        UpdateRouteRequest updateRoute = new UpdateRouteRequest();
        updateRoute.setEstimatedDurationMinutes(55);
        mockMvc.perform(put("/api/v1/admin/routes/" + routeId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRoute)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.estimatedDurationMinutes").value(55));

        // 4. Admin re-sequences / sets Route stops (e.g. 2 stops now)
        RouteStopInputDto newStop1 = new RouteStopInputDto(java.util.UUID.fromString(stopAId), 1, new BigDecimal("0.00"), 0);
        RouteStopInputDto newStop2 = new RouteStopInputDto(java.util.UUID.fromString(stopCId), 2, new BigDecimal("15.20"), 48);
        mockMvc.perform(put("/api/v1/admin/routes/" + routeId + "/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(List.of(newStop1, newStop2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stops.length()").value(2));

        // 5. Admin updates Route status
        mockMvc.perform(patch("/api/v1/admin/routes/" + routeId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "ACTIVE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        // 6. Public route endpoints
        // Public get active routes
        mockMvc.perform(get("/api/v1/routes/active"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());

        // Public get route summary
        mockMvc.perform(get("/api/v1/routes/" + routeId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.routeNumber").value(routeNumber));

        // Public get route details with stops
        mockMvc.perform(get("/api/v1/routes/" + routeId + "/details"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stops").isArray())
                .andExpect(jsonPath("$.data.stops.length()").value(2));

        // Public search routes
        mockMvc.perform(get("/api/v1/routes/search?query=Katraj"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").isArray());

        // Public get routes passing through Stop A
        mockMvc.perform(get("/api/v1/stops/" + stopAId + "/routes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());

        // 7. Admin soft delete Route
        mockMvc.perform(delete("/api/v1/admin/routes/" + routeId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 8. Verify Route returns 404
        mockMvc.perform(get("/api/v1/routes/" + routeId))
                .andExpect(status().isNotFound());
    }
}
