package com.smarttransit.maintenance;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.alert.dto.CreateEmergencyAlertRequest;
import com.smarttransit.alert.dto.ResolveAlertRequest;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.driver.dto.CreateDriverRequest;
import com.smarttransit.entity.*;
import com.smarttransit.maintenance.dto.CreateMaintenanceRequest;
import com.smarttransit.maintenance.dto.UpdateMaintenanceRequest;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class FleetMaintenanceAndAlertIntegrationTest {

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
        busReq.setRegistrationNumber("MH-20-MNT-" + (ts % 10000));
        busReq.setBusNumber("MNT-" + (ts % 10000));
        busReq.setBusType(BusType.STANDARD);
        busReq.setCapacity(42);
        busReq.setStatus(BusStatus.ACTIVE);
        String busRes = mockMvc.perform(post("/api/v1/admin/buses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(busReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        busId = UUID.fromString(objectMapper.readTree(busRes).path("data").path("id").asText());

        // 3. Create Driver
        String driverEmail = "driver_mnt_" + ts + "@smarttransit.com";
        CreateDriverRequest driverReq = new CreateDriverRequest();
        driverReq.setName("Hardik Pandya");
        driverReq.setEmail(driverEmail);
        driverReq.setPassword("Driver@123");
        driverReq.setLicenseNumber("DL-MNT-" + (ts % 100000));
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
    }

    @Test
    void testBusMaintenanceLifecycleAndBusStatusUpdate() throws Exception {
        // 1. Admin schedules maintenance
        CreateMaintenanceRequest createReq = new CreateMaintenanceRequest();
        createReq.setBusId(busId);
        createReq.setMaintenanceType(MaintenanceType.ROUTINE);
        createReq.setDescription("Brake fluid replacement and 20,000 km general service");
        createReq.setScheduledDate(LocalDate.now().plusDays(2));
        createReq.setCost(new BigDecimal("3500.00"));
        createReq.setMechanicName("Kiran Auto Works");
        createReq.setMechanicContact("9876543210");
        createReq.setOdometerReading(new BigDecimal("21450.50"));
        createReq.setStatus(MaintenanceStatus.SCHEDULED);

        String createRes = mockMvc.perform(post("/api/v1/admin/maintenance")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.busId").value(busId.toString()))
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"))
                .andExpect(jsonPath("$.data.maintenanceType").value("ROUTINE"))
                .andReturn().getResponse().getContentAsString();

        String recordId = objectMapper.readTree(createRes).path("data").path("id").asText();

        // 2. Start maintenance: status -> IN_PROGRESS, bus status becomes MAINTENANCE
        UpdateMaintenanceRequest startReq = new UpdateMaintenanceRequest();
        startReq.setStatus(MaintenanceStatus.IN_PROGRESS);

        mockMvc.perform(put("/api/v1/admin/maintenance/" + recordId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(startReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"));

        // Verify Bus entity status changed to MAINTENANCE
        mockMvc.perform(get("/api/v1/admin/buses/" + busId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("MAINTENANCE"));

        // 3. Complete maintenance: status -> COMPLETED, bus status restored to ACTIVE
        UpdateMaintenanceRequest completeReq = new UpdateMaintenanceRequest();
        completeReq.setStatus(MaintenanceStatus.COMPLETED);
        completeReq.setCompletedDate(LocalDate.now());
        completeReq.setCost(new BigDecimal("3650.00"));
        completeReq.setNotes("Brake pads replaced and tire pressure normalized");

        mockMvc.perform(put("/api/v1/admin/maintenance/" + recordId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(completeReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"))
                .andExpect(jsonPath("$.data.cost").value(3650.00));

        // Verify Bus entity status restored to ACTIVE
        mockMvc.perform(get("/api/v1/admin/buses/" + busId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        // 4. Query Bus Maintenance History
        mockMvc.perform(get("/api/v1/admin/maintenance/bus/" + busId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content", hasSize(greaterThanOrEqualTo(1))));
    }

    @Test
    void testDriverEmergencyAlertAndDispatcherResolution() throws Exception {
        // 1. Driver raises emergency SOS alert
        CreateEmergencyAlertRequest alertReq = new CreateEmergencyAlertRequest();
        alertReq.setAlertType(AlertType.SOS);
        alertReq.setSeverity(AlertSeverity.CRITICAL);
        alertReq.setDescription("Medical emergency onboard passenger collapsed");
        alertReq.setLatitude(new BigDecimal("19.8800000"));
        alertReq.setLongitude(new BigDecimal("75.3450000"));
        alertReq.setBusId(busId);

        String alertRes = mockMvc.perform(post("/api/v1/driver/alerts/emergency")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(alertReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.alertType").value("SOS"))
                .andExpect(jsonPath("$.data.severity").value("CRITICAL"))
                .andExpect(jsonPath("$.data.resolved").value(false))
                .andReturn().getResponse().getContentAsString();

        String alertId = objectMapper.readTree(alertRes).path("data").path("id").asText();

        // 2. Dispatcher checks active unresolved alerts feed
        mockMvc.perform(get("/api/v1/admin/alerts/active")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.content[0].resolved").value(false));

        // 3. Dispatcher views unresolved count
        mockMvc.perform(get("/api/v1/admin/alerts/count/unresolved")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unresolvedAlerts", greaterThanOrEqualTo(1)));

        // 4. Dispatcher resolves emergency incident
        ResolveAlertRequest resolveReq = new ResolveAlertRequest("Ambulance dispatched to Seven Hills. Passenger attended and safe.");
        mockMvc.perform(post("/api/v1/admin/alerts/" + alertId + "/resolve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(resolveReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.resolved").value(true))
                .andExpect(jsonPath("$.data.resolutionNotes").value("Ambulance dispatched to Seven Hills. Passenger attended and safe."))
                .andExpect(jsonPath("$.data.resolvedByName").isNotEmpty())
                .andExpect(jsonPath("$.data.resolvedAt").isNotEmpty());

        // 5. Driver checks their reported alerts
        mockMvc.perform(get("/api/v1/driver/alerts/my-alerts")
                        .header("Authorization", "Bearer " + driverToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].id").value(alertId));
    }
}
