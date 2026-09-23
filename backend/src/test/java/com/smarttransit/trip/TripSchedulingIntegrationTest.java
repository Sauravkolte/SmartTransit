package com.smarttransit.trip;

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
import com.smarttransit.trip.dto.*;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class TripSchedulingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String driverToken;
    private UUID busId;
    private UUID driverId;
    private UUID routeId;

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
        busReq.setRegistrationNumber("MH-20-TR-" + (ts % 10000));
        busReq.setBusNumber("TRP-" + (ts % 10000));
        busReq.setBusType(BusType.STANDARD);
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
        String driverEmail = "driver_trip_" + ts + "@smarttransit.com";
        CreateDriverRequest driverReq = new CreateDriverRequest();
        driverReq.setName("Suresh Raina");
        driverReq.setEmail(driverEmail);
        driverReq.setPassword("Driver@123");
        driverReq.setLicenseNumber("DL-TRIP-" + (ts % 100000));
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
        routeReq.setRouteNumber("TR-" + (ts % 10000));
        routeReq.setRouteName("Deolai to Railway Station");
        routeReq.setSource("Deolai Chowk");
        routeReq.setDestination("Railway Station");
        routeReq.setStatus(RouteStatus.ACTIVE);
        String routeRes = mockMvc.perform(post("/api/v1/admin/routes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(routeReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        routeId = UUID.fromString(objectMapper.readTree(routeRes).path("data").path("id").asText());
    }

    @Test
    void testTripSchedulingAndDriverLifecycle() throws Exception {
        // 1. Admin schedules a trip
        CreateTripRequest tripReq = new CreateTripRequest(
                busId,
                driverId,
                routeId,
                LocalDateTime.now().plusHours(1),
                "Morning express transit service"
        );

        String tripRes = mockMvc.perform(post("/api/v1/admin/trips")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tripReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"))
                .andExpect(jsonPath("$.data.busId").value(busId.toString()))
                .andExpect(jsonPath("$.data.driverId").value(driverId.toString()))
                .andReturn().getResponse().getContentAsString();

        String tripId = objectMapper.readTree(tripRes).path("data").path("id").asText();

        // 2. Driver starts trip
        DriverTripActionRequest startAction = new DriverTripActionRequest();
        startAction.setLatitude(new BigDecimal("19.8762000"));
        startAction.setLongitude(new BigDecimal("75.3433000"));
        startAction.setPassengerCount(10);

        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/start")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(startAction)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.data.passengerCount").value(10));

        // 3. Conflict check: Attempting to schedule another trip with the same driver currently IN_PROGRESS must fail
        CreateTripRequest conflictTripReq = new CreateTripRequest(
                busId,
                driverId,
                routeId,
                LocalDateTime.now().plusHours(3),
                "Conflicting trip"
        );
        mockMvc.perform(post("/api/v1/admin/trips")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(conflictTripReq)))
                .andExpect(status().isBadRequest());

        // 4. Driver pauses trip
        DriverTripActionRequest pauseAction = new DriverTripActionRequest();
        pauseAction.setNotes("Traffic hold up at Kranti Chowk");
        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/pause")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pauseAction)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PAUSED"));

        // 5. Driver resumes trip
        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/resume")
                        .header("Authorization", "Bearer " + driverToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"));

        // 6. Driver completes trip
        DriverTripActionRequest completeAction = new DriverTripActionRequest();
        completeAction.setLatitude(new BigDecimal("19.8680000"));
        completeAction.setLongitude(new BigDecimal("75.3210000"));
        completeAction.setDistanceTravelledKm(new BigDecimal("12.40"));
        completeAction.setPassengerCount(42);

        mockMvc.perform(post("/api/v1/driver/trips/" + tripId + "/complete")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(completeAction)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"))
                .andExpect(jsonPath("$.data.passengerCount").value(42))
                .andExpect(jsonPath("$.data.distanceTravelledKm").value(12.4));

        // 7. Public passenger query: trip by ID
        mockMvc.perform(get("/api/v1/trips/" + tripId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(tripId))
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        // 8. Public upcoming trips for route
        mockMvc.perform(get("/api/v1/trips/route/" + routeId + "/upcoming"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());
    }

    @Test
    void testTripCancellationAndShiftAllocations() throws Exception {
        // 1. Admin schedules a trip and cancels it
        CreateTripRequest tripReq = new CreateTripRequest(
                busId,
                driverId,
                routeId,
                LocalDateTime.now().plusHours(4),
                "Evening transit run"
        );
        String tripRes = mockMvc.perform(post("/api/v1/admin/trips")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tripReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String tripId = objectMapper.readTree(tripRes).path("data").path("id").asText();

        // Cancel trip
        mockMvc.perform(post("/api/v1/admin/trips/" + tripId + "/cancel")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Inclement weather warning"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        // 2. Admin creates Driver Shift Allocation
        CreateDriverAssignmentRequest driverAssign = new CreateDriverAssignmentRequest();
        driverAssign.setDriverId(driverId);
        driverAssign.setBusId(busId);
        driverAssign.setRouteId(routeId);
        driverAssign.setStartDate(LocalDate.now());
        driverAssign.setEndDate(LocalDate.now().plusDays(7));
        driverAssign.setNotes("Regular morning shift duty");

        mockMvc.perform(post("/api/v1/admin/trips/assignments/driver")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(driverAssign)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.type").value("DRIVER"))
                .andExpect(jsonPath("$.data.driverId").value(driverId.toString()));

        // Get Driver Shift Allocations
        mockMvc.perform(get("/api/v1/admin/trips/assignments/driver?page=0&size=5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").isArray());

        // 3. Admin creates Bus-to-Route Allocation
        CreateBusAssignmentRequest busAssign = new CreateBusAssignmentRequest();
        busAssign.setBusId(busId);
        busAssign.setRouteId(routeId);
        busAssign.setStartDate(LocalDate.now());
        busAssign.setEndDate(LocalDate.now().plusMonths(1));

        mockMvc.perform(post("/api/v1/admin/trips/assignments/bus")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(busAssign)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.type").value("BUS"))
                .andExpect(jsonPath("$.data.busId").value(busId.toString()));

        // Get Bus Allocations
        mockMvc.perform(get("/api/v1/admin/trips/assignments/bus?page=0&size=5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").isArray());
    }
}
