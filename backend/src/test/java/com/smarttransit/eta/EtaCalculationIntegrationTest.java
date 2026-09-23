package com.smarttransit.eta;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.driver.dto.CreateDriverRequest;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import com.smarttransit.entity.DriverStatus;
import com.smarttransit.entity.RouteStatus;
import com.smarttransit.entity.StopStatus;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.route.dto.CreateRouteRequest;
import com.smarttransit.stop.dto.CreateStopRequest;
import com.smarttransit.route.dto.RouteStopInputDto;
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
public class EtaCalculationIntegrationTest {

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
    private UUID stop1Id;
    private UUID stop2Id;
    private UUID stop3Id;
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
        busReq.setRegistrationNumber("MH-20-ETA-" + (ts % 10000));
        busReq.setBusNumber("ETA-" + (ts % 10000));
        busReq.setBusType(BusType.STANDARD);
        busReq.setCapacity(40);
        busReq.setStatus(BusStatus.ACTIVE);
        String busRes = mockMvc.perform(post("/api/v1/admin/buses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(busReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        busId = UUID.fromString(objectMapper.readTree(busRes).path("data").path("id").asText());

        // 3. Create Driver
        String driverEmail = "driver_eta_" + ts + "@smarttransit.com";
        CreateDriverRequest driverReq = new CreateDriverRequest();
        driverReq.setName("Jasprit Bumrah");
        driverReq.setEmail(driverEmail);
        driverReq.setPassword("Driver@123");
        driverReq.setLicenseNumber("DL-ETA-" + (ts % 100000));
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

        // 4. Create 3 Ordered Stops
        CreateStopRequest stopReq1 = new CreateStopRequest();
        stopReq1.setStopName("Cidco Stand " + ts);
        stopReq1.setStopCode("S1-" + (ts % 10000));
        stopReq1.setLatitude(new BigDecimal("19.8760000"));
        stopReq1.setLongitude(new BigDecimal("75.3400000"));
        stopReq1.setStatus(StopStatus.ACTIVE);
        String s1Res = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopReq1)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        stop1Id = UUID.fromString(objectMapper.readTree(s1Res).path("data").path("id").asText());

        CreateStopRequest stopReq2 = new CreateStopRequest();
        stopReq2.setStopName("Seven Hills " + ts);
        stopReq2.setStopCode("S2-" + (ts % 10000));
        stopReq2.setLatitude(new BigDecimal("19.8820000"));
        stopReq2.setLongitude(new BigDecimal("75.3480000"));
        stopReq2.setStatus(StopStatus.ACTIVE);
        String s2Res = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopReq2)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        stop2Id = UUID.fromString(objectMapper.readTree(s2Res).path("data").path("id").asText());

        CreateStopRequest stopReq3 = new CreateStopRequest();
        stopReq3.setStopName("Kranti Chowk " + ts);
        stopReq3.setStopCode("S3-" + (ts % 10000));
        stopReq3.setLatitude(new BigDecimal("19.8900000"));
        stopReq3.setLongitude(new BigDecimal("75.3560000"));
        stopReq3.setStatus(StopStatus.ACTIVE);
        String s3Res = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopReq3)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        stop3Id = UUID.fromString(objectMapper.readTree(s3Res).path("data").path("id").asText());

        // 5. Create Route with the 3 stops
        CreateRouteRequest routeReq = new CreateRouteRequest();
        routeReq.setRouteNumber("R-ETA-" + (ts % 10000));
        routeReq.setRouteName("Cidco to Kranti Chowk Corridor");
        routeReq.setSource("Cidco Stand");
        routeReq.setDestination("Kranti Chowk");
        routeReq.setDistanceKm(new BigDecimal("6.00"));
        routeReq.setEstimatedDurationMinutes(20);
        routeReq.setStatus(RouteStatus.ACTIVE);

        RouteStopInputDto rStop1 = new RouteStopInputDto(stop1Id, 1, new BigDecimal("0.00"), 0);
        RouteStopInputDto rStop2 = new RouteStopInputDto(stop2Id, 2, new BigDecimal("2.50"), 8);
        RouteStopInputDto rStop3 = new RouteStopInputDto(stop3Id, 3, new BigDecimal("6.00"), 20);
        routeReq.setStops(List.of(rStop1, rStop2, rStop3));

        String routeRes = mockMvc.perform(post("/api/v1/admin/routes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(routeReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        routeId = UUID.fromString(objectMapper.readTree(routeRes).path("data").path("id").asText());

        // 6. Schedule Trip and Start it
        CreateTripRequest tripReq = new CreateTripRequest();
        tripReq.setRouteId(routeId);
        tripReq.setBusId(busId);
        tripReq.setDriverId(driverId);
        tripReq.setScheduledStartTime(LocalDateTime.now().minusMinutes(2));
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
    void testDynamicTripEtaAndProgression() throws Exception {
        // 1. Driver reports location at Stop 1 (Cidco Stand)
        GpsTelemetryIngestRequest ping1 = new GpsTelemetryIngestRequest(
                new BigDecimal("19.8760000"),
                new BigDecimal("75.3400000"),
                new BigDecimal("22.0"),
                new BigDecimal("45.0"),
                new BigDecimal("4.0"),
                new BigDecimal("580.0"),
                LocalDateTime.now(),
                tripId,
                busId
        );

        mockMvc.perform(post("/api/v1/driver/location")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ping1)))
                .andExpect(status().isOk());

        // 2. Query Trip ETA: Should identify remaining stops and ETAs
        mockMvc.perform(get("/api/v1/eta/trip/" + tripId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.tripId").value(tripId.toString()))
                .andExpect(jsonPath("$.data.busId").value(busId.toString()))
                .andExpect(jsonPath("$.data.remainingStops", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.nextStop").isNotEmpty())
                .andExpect(jsonPath("$.data.nextStop.etaMinutes", greaterThanOrEqualTo(1)));

        // 3. Verify Redis cache for Trip ETA
        String redisTripKey = "smarttransit:eta:trip:" + tripId;
        Object cachedTripEta = redisTemplate.opsForValue().get(redisTripKey);
        assertNotNull(cachedTripEta, "Trip ETA must be cached in Redis");

        // 4. Query Bus ETA
        mockMvc.perform(get("/api/v1/eta/bus/" + busId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.busId").value(busId.toString()));

        // 5. Query Route ETAs
        mockMvc.perform(get("/api/v1/eta/route/" + routeId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].tripId").value(tripId.toString()));
    }

    @Test
    void testStopArrivalTimetable() throws Exception {
        // 1. Bus at Stop 1 approaching Stop 2
        GpsTelemetryIngestRequest ping = new GpsTelemetryIngestRequest(
                new BigDecimal("19.8765000"),
                new BigDecimal("75.3405000"),
                new BigDecimal("30.0"),
                new BigDecimal("50.0"),
                new BigDecimal("3.0"),
                new BigDecimal("582.0"),
                LocalDateTime.now(),
                tripId,
                busId
        );

        mockMvc.perform(post("/api/v1/driver/location")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ping)))
                .andExpect(status().isOk());

        // 2. Passenger queries Stop 2 arrival board
        mockMvc.perform(get("/api/v1/eta/stop/" + stop2Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.stopId").value(stop2Id.toString()))
                .andExpect(jsonPath("$.data.arrivals", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.arrivals[0].busId").value(busId.toString()))
                .andExpect(jsonPath("$.data.arrivals[0].etaMinutes", greaterThan(0)));

        // 3. Verify Redis cache for Stop ETA
        String redisStopKey = "smarttransit:eta:stop:" + stop2Id;
        Object cachedStopEta = redisTemplate.opsForValue().get(redisStopKey);
        assertNotNull(cachedStopEta, "Stop ETA must be cached in Redis");
    }
}
