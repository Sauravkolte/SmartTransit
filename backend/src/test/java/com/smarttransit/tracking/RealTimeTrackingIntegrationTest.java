package com.smarttransit.tracking;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.driver.dto.CreateDriverRequest;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import com.smarttransit.entity.DriverStatus;
import com.smarttransit.entity.RouteStatus;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.route.dto.CreateRouteRequest;
import com.smarttransit.tracking.dto.BatchGpsTelemetryRequest;
import com.smarttransit.tracking.dto.GpsTelemetryIngestRequest;
import com.smarttransit.trip.dto.CreateTripRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class RealTimeTrackingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    private String adminToken;
    private String driverToken;
    private UUID busId;
    private UUID driverId;
    private UUID routeId;
    private UUID tripId;

    @BeforeEach
    void setUp() throws Exception {
        userRepository.findByEmailAndDeletedFalse("admin@smarttransit.com").ifPresent(admin -> {
            admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
            userRepository.save(admin);
        });

        // 1. Admin login
        LoginRequest adminLogin = new LoginRequest("admin@smarttransit.com", "Admin@123");
        String adminLoginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adminLogin)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        adminToken = objectMapper.readTree(adminLoginRes).path("data").path("accessToken").asText();

        long ts = System.currentTimeMillis();

        // 2. Create Bus
        CreateBusRequest busReq = new CreateBusRequest();
        busReq.setRegistrationNumber("MH-20-TK-" + (ts % 10000));
        busReq.setBusNumber("TRK-" + (ts % 10000));
        busReq.setBusType(BusType.ELECTRIC);
        busReq.setCapacity(50);
        busReq.setStatus(BusStatus.ACTIVE);
        String busRes = mockMvc.perform(post("/api/v1/admin/buses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(busReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        busId = UUID.fromString(objectMapper.readTree(busRes).path("data").path("id").asText());

        // 3. Create Driver
        String driverEmail = "driver_trk_" + ts + "@smarttransit.com";
        CreateDriverRequest driverReq = new CreateDriverRequest();
        driverReq.setName("Rohit Sharma");
        driverReq.setEmail(driverEmail);
        driverReq.setPassword("Driver@123");
        driverReq.setLicenseNumber("DL-TRK-" + (ts % 100000));
        driverReq.setLicenseExpiry(LocalDate.now().plusYears(5));
        driverReq.setStatus(DriverStatus.AVAILABLE);
        String driverRes = mockMvc.perform(post("/api/v1/admin/drivers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(driverReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        driverId = UUID.fromString(objectMapper.readTree(driverRes).path("data").path("id").asText());

        // Driver login
        LoginRequest driverLogin = new LoginRequest(driverEmail, "Driver@123");
        String driverLoginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(driverLogin)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        driverToken = objectMapper.readTree(driverLoginRes).path("data").path("accessToken").asText();

        // 4. Create Route
        CreateRouteRequest routeReq = new CreateRouteRequest();
        routeReq.setRouteNumber("R-TRK-" + (ts % 10000));
        routeReq.setRouteName("Cidco to Kranti Chowk");
        routeReq.setSource("Cidco Bus Stand");
        routeReq.setDestination("Kranti Chowk");
        routeReq.setDistanceKm(new BigDecimal("9.5"));
        routeReq.setEstimatedDurationMinutes(30);
        routeReq.setStatus(RouteStatus.ACTIVE);
        String routeRes = mockMvc.perform(post("/api/v1/admin/routes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(routeReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        routeId = UUID.fromString(objectMapper.readTree(routeRes).path("data").path("id").asText());

        // 5. Schedule Trip and Start it
        CreateTripRequest tripReq = new CreateTripRequest();
        tripReq.setRouteId(routeId);
        tripReq.setBusId(busId);
        tripReq.setDriverId(driverId);
        tripReq.setScheduledStartTime(LocalDateTime.now().minusMinutes(5));
        String tripRes = mockMvc.perform(post("/api/v1/admin/trips")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tripReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        tripId = UUID.fromString(objectMapper.readTree(tripRes).path("data").path("id").asText());

        // Driver starts trip
        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/start")
                        .header("Authorization", "Bearer " + driverToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"));
    }

    @Test
    void testSingleGpsPingIngestionAndRedisCaching() throws Exception {
        GpsTelemetryIngestRequest ping = new GpsTelemetryIngestRequest(
                new BigDecimal("19.8761234"),
                new BigDecimal("75.3421567"),
                new BigDecimal("35.5"),
                new BigDecimal("182.0"),
                new BigDecimal("4.2"),
                new BigDecimal("580.0"),
                LocalDateTime.now(),
                tripId,
                busId
        );

        // 1. Driver posts GPS ping
        mockMvc.perform(post("/api/v1/driver/location")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ping)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.busId").value(busId.toString()))
                .andExpect(jsonPath("$.data.tripId").value(tripId.toString()))
                .andExpect(jsonPath("$.data.latitude").value(19.8761234))
                .andExpect(jsonPath("$.data.longitude").value(75.3421567))
                .andExpect(jsonPath("$.data.speed").value(35.5))
                .andExpect(jsonPath("$.data.bearing").value(182.0));

        // 2. Verify Redis cache directly
        String redisKey = "smarttransit:bus:location:" + busId;
        Object cachedValue = redisTemplate.opsForValue().get(redisKey);
        assertNotNull(cachedValue, "Telemetry must be cached in Redis under " + redisKey);

        // 3. Public passenger tracking by bus ID
        mockMvc.perform(get("/api/v1/tracking/bus/" + busId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.busId").value(busId.toString()))
                .andExpect(jsonPath("$.data.latitude").value(19.8761234))
                .andExpect(jsonPath("$.data.longitude").value(75.3421567));

        // 4. Public passenger tracking by route ID
        mockMvc.perform(get("/api/v1/tracking/route/" + routeId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].busId").value(busId.toString()));

        // 5. Public passenger tracking by trip ID
        mockMvc.perform(get("/api/v1/tracking/trip/" + tripId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.tripId").value(tripId.toString()));

        // 6. Bus location history
        mockMvc.perform(get("/api/v1/tracking/bus/" + busId + "/history?limit=10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].busId").value(busId.toString()));

        // 7. Trip trajectory
        mockMvc.perform(get("/api/v1/tracking/trip/" + tripId + "/trajectory"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].tripId").value(tripId.toString()));

        // 8. Admin fleet view
        mockMvc.perform(get("/api/v1/admin/tracking/fleet")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))));
    }

    @Test
    void testBatchGpsTelemetryReplay() throws Exception {
        LocalDateTime baseTime = LocalDateTime.now().minusMinutes(2);
        GpsTelemetryIngestRequest p1 = new GpsTelemetryIngestRequest(
                new BigDecimal("19.8751000"),
                new BigDecimal("75.3401000"),
                new BigDecimal("28.0"),
                new BigDecimal("180.0"),
                new BigDecimal("5.0"),
                new BigDecimal("575.0"),
                baseTime,
                tripId,
                busId
        );

        GpsTelemetryIngestRequest p2 = new GpsTelemetryIngestRequest(
                new BigDecimal("19.8772000"),
                new BigDecimal("75.3432000"),
                new BigDecimal("42.0"),
                new BigDecimal("185.0"),
                new BigDecimal("3.5"),
                new BigDecimal("578.0"),
                baseTime.plusMinutes(1),
                tripId,
                busId
        );

        BatchGpsTelemetryRequest batch = new BatchGpsTelemetryRequest(List.of(p1, p2));

        mockMvc.perform(post("/api/v1/driver/location/batch")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(batch)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[1].speed").value(42.0));

        // Verify latest location reflects last packet in batch
        mockMvc.perform(get("/api/v1/tracking/bus/" + busId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.latitude").value(19.8772000))
                .andExpect(jsonPath("$.data.longitude").value(75.3432000));
    }
}
