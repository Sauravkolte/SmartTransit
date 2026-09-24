package com.smarttransit.driver;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.alert.dto.CreateEmergencyAlertRequest;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.driver.dto.CreateDriverRequest;
import com.smarttransit.entity.AlertSeverity;
import com.smarttransit.entity.AlertType;
import com.smarttransit.entity.BusStatus;
import com.smarttransit.entity.BusType;
import com.smarttransit.entity.DriverStatus;
import com.smarttransit.entity.RouteStatus;
import com.smarttransit.notification.dto.RegisterDeviceTokenRequest;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.route.dto.CreateRouteRequest;
import com.smarttransit.tracking.dto.BatchGpsTelemetryRequest;
import com.smarttransit.tracking.dto.GpsTelemetryIngestRequest;
import com.smarttransit.trip.dto.CreateTripRequest;
import com.smarttransit.trip.dto.DriverTripActionRequest;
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
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class DriverMobileIntegrationTest {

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
        busReq.setRegistrationNumber("MH-12-DV-" + (ts % 10000));
        busReq.setBusNumber("BUS-DV-" + (ts % 10000));
        busReq.setBusType(BusType.ELECTRIC);
        busReq.setCapacity(45);
        busReq.setStatus(BusStatus.ACTIVE);
        String busRes = mockMvc.perform(post("/api/v1/admin/buses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(busReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        busId = UUID.fromString(objectMapper.readTree(busRes).path("data").path("id").asText());

        // 3. Create Driver
        String driverEmail = "driver_mob_" + ts + "@smarttransit.com";
        CreateDriverRequest driverReq = new CreateDriverRequest();
        driverReq.setName("Suresh Raina");
        driverReq.setEmail(driverEmail);
        driverReq.setPassword("Driver@123");
        driverReq.setLicenseNumber("DL-MOB-" + (ts % 100000));
        driverReq.setLicenseExpiry(LocalDate.now().plusYears(3));
        driverReq.setStatus(DriverStatus.AVAILABLE);
        String driverRes = mockMvc.perform(post("/api/v1/admin/drivers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(driverReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        driverId = UUID.fromString(objectMapper.readTree(driverRes).path("data").path("id").asText());

        // Assign bus to driver
        Map<String, String> assignBusPayload = new HashMap<>();
        assignBusPayload.put("busId", busId.toString());
        mockMvc.perform(post("/api/v1/admin/drivers/" + driverId + "/assign-bus")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(assignBusPayload)))
                .andExpect(status().isOk());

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
        routeReq.setRouteNumber("R-MOB-" + (ts % 10000));
        routeReq.setRouteName("Pune Station to Katraj Hub");
        routeReq.setSource("Pune Station");
        routeReq.setDestination("Katraj Hub");
        routeReq.setDistanceKm(new BigDecimal("14.5"));
        routeReq.setEstimatedDurationMinutes(40);
        routeReq.setStatus(RouteStatus.ACTIVE);
        String routeRes = mockMvc.perform(post("/api/v1/admin/routes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(routeReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        routeId = UUID.fromString(objectMapper.readTree(routeRes).path("data").path("id").asText());

        // 5. Create Scheduled Trip assigned to Driver & Bus
        CreateTripRequest tripReq = new CreateTripRequest();
        tripReq.setBusId(busId);
        tripReq.setDriverId(driverId);
        tripReq.setRouteId(routeId);
        tripReq.setScheduledStartTime(LocalDateTime.now().plusMinutes(10));
        tripReq.setNotes("Regular scheduled morning run");

        String tripRes = mockMvc.perform(post("/api/v1/admin/trips")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tripReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        tripId = UUID.fromString(objectMapper.readTree(tripRes).path("data").path("id").asText());
    }

    @Test
    void testDriverProfileAndDutyStatusLifecycle() throws Exception {
        // 1. Get driver profile
        mockMvc.perform(get("/api/v1/driver/profile")
                        .header("Authorization", "Bearer " + driverToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.licenseNumber", containsString("DL-MOB-")))
                .andExpect(jsonPath("$.data.assignedBus.id", is(busId.toString())));

        // 2. Update status to ON_TRIP
        Map<String, String> statusBody = new HashMap<>();
        statusBody.put("status", "ON_TRIP");

        mockMvc.perform(patch("/api/v1/driver/status")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(statusBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("ON_TRIP")));

        // 3. Update status back to AVAILABLE
        statusBody.put("status", "AVAILABLE");
        mockMvc.perform(patch("/api/v1/driver/status")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(statusBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("AVAILABLE")));
    }

    @Test
    void testDriverDeviceTokenRegistration() throws Exception {
        RegisterDeviceTokenRequest tokenReq = new RegisterDeviceTokenRequest();
        tokenReq.setToken("fcm_driver_device_token_abc_12345");

        mockMvc.perform(post("/api/v1/driver/device-token")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tokenReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        // Patch FCM token directly on driver profile
        Map<String, String> fcmBody = new HashMap<>();
        fcmBody.put("fcmToken", "fcm_driver_device_token_updated_67890");

        mockMvc.perform(patch("/api/v1/driver/fcm-token")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(fcmBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fcmToken", is("fcm_driver_device_token_updated_67890")));
    }

    @Test
    void testDriverTripExecutionLifecycle() throws Exception {
        // 1. Get assigned trips
        mockMvc.perform(get("/api/v1/driver/trips")
                        .header("Authorization", "Bearer " + driverToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].id", is(tripId.toString())));

        // 2. Start trip
        DriverTripActionRequest startReq = new DriverTripActionRequest();
        startReq.setLatitude(new BigDecimal("18.520430"));
        startReq.setLongitude(new BigDecimal("73.856743"));
        startReq.setPassengerCount(5);
        startReq.setNotes("Driver started morning route");

        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/start")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(startReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("IN_PROGRESS")))
                .andExpect(jsonPath("$.data.passengerCount", is(5)));

        // 3. Pause trip
        DriverTripActionRequest pauseReq = new DriverTripActionRequest();
        pauseReq.setNotes("Traffic congestion at Swargate junction");

        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/pause")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pauseReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("PAUSED")));

        // 4. Resume trip
        DriverTripActionRequest resumeReq = new DriverTripActionRequest();
        resumeReq.setNotes("Traffic cleared, resuming schedule");

        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/resume")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(resumeReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("IN_PROGRESS")));

        // 5. Complete trip
        DriverTripActionRequest completeReq = new DriverTripActionRequest();
        completeReq.setDistanceTravelledKm(new BigDecimal("14.5"));
        completeReq.setPassengerCount(38);
        completeReq.setNotes("Reached Katraj terminal smoothly");

        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/complete")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(completeReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("COMPLETED")))
                .andExpect(jsonPath("$.data.passengerCount", is(38)));
    }

    @Test
    void testDriverGpsIngestionAndRedisCaching() throws Exception {
        // 1. Single GPS ping
        GpsTelemetryIngestRequest ping = new GpsTelemetryIngestRequest();
        ping.setBusId(busId);
        ping.setTripId(tripId);
        ping.setLatitude(new BigDecimal("18.525500"));
        ping.setLongitude(new BigDecimal("73.861000"));
        ping.setSpeed(new BigDecimal("35.5"));
        ping.setBearing(new BigDecimal("82.0"));
        ping.setRecordedAt(LocalDateTime.now());

        mockMvc.perform(post("/api/v1/driver/location")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ping)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        // 2. Batch GPS sync (simulating offline reconnect)
        List<GpsTelemetryIngestRequest> batchList = new ArrayList<>();
        for (int i = 1; i <= 3; i++) {
            GpsTelemetryIngestRequest p = new GpsTelemetryIngestRequest();
            p.setBusId(busId);
            p.setTripId(tripId);
            p.setLatitude(new BigDecimal("18.52" + (6000 + i * 200)));
            p.setLongitude(new BigDecimal("73.86" + (2000 + i * 200)));
            p.setSpeed(new BigDecimal("40.0"));
            p.setBearing(new BigDecimal("90.0"));
            p.setRecordedAt(LocalDateTime.now().minusSeconds(30 - i * 10));
            batchList.add(p);
        }
        BatchGpsTelemetryRequest batchReq = new BatchGpsTelemetryRequest(batchList);

        mockMvc.perform(post("/api/v1/driver/location/batch")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(batchReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(3)))
                .andExpect(jsonPath("$.data[0].busId", is(busId.toString())));

        // 3. Verify public telemetry endpoint retrieves latest location
        mockMvc.perform(get("/api/v1/tracking/bus/" + busId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.busId", is(busId.toString())))
                .andExpect(jsonPath("$.data.speed", notNullValue()));
    }

    @Test
    void testDriverEmergencySosBroadcast() throws Exception {
        CreateEmergencyAlertRequest sosReq = new CreateEmergencyAlertRequest();
        sosReq.setAlertType(AlertType.ACCIDENT);
        sosReq.setSeverity(AlertSeverity.CRITICAL);
        sosReq.setDescription("Minor bumper collision with two-wheeler, passengers safe");
        sosReq.setLatitude(new BigDecimal("18.518200"));
        sosReq.setLongitude(new BigDecimal("73.854300"));
        sosReq.setSpeedAtAlert(new BigDecimal("0.0"));
        sosReq.setBusId(busId);
        sosReq.setTripId(tripId);

        mockMvc.perform(post("/api/v1/driver/alerts/emergency")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sosReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.alertType", is("ACCIDENT")))
                .andExpect(jsonPath("$.data.severity", is("CRITICAL")))
                .andExpect(jsonPath("$.data.resolved", is(false)));

        // Verify alert history contains the incident
        mockMvc.perform(get("/api/v1/driver/alerts/my-alerts")
                        .header("Authorization", "Bearer " + driverToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].alertType", is("ACCIDENT")));
    }

    @Test
    void testConcurrentFleetTelemetryPerformance() throws Exception {
        int threadCount = 10;
        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch latch = new CountDownLatch(threadCount);
        AtomicInteger successCounter = new AtomicInteger(0);

        for (int i = 0; i < threadCount; i++) {
            final int index = i;
            executor.submit(() -> {
                try {
                    GpsTelemetryIngestRequest ping = new GpsTelemetryIngestRequest();
                    ping.setBusId(busId);
                    ping.setTripId(tripId);
                    ping.setLatitude(new BigDecimal("18.52000" + index));
                    ping.setLongitude(new BigDecimal("73.85600" + index));
                    ping.setSpeed(new BigDecimal("30." + index));
                    ping.setBearing(new BigDecimal(45.0 + index));
                    ping.setRecordedAt(LocalDateTime.now());

                    mockMvc.perform(post("/api/v1/driver/location")
                                    .header("Authorization", "Bearer " + driverToken)
                                    .contentType(MediaType.APPLICATION_JSON)
                                    .content(objectMapper.writeValueAsString(ping)))
                            .andExpect(status().isOk());

                    successCounter.incrementAndGet();
                } catch (Exception e) {
                    // Log failure if any
                } finally {
                    latch.countDown();
                }
            });
        }

        latch.await();
        executor.shutdown();

        assertEquals(threadCount, successCounter.get(), "All concurrent telemetry pings must succeed");
    }
}
