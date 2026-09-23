package com.smarttransit.system;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.entity.SettingDataType;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.system.dto.CreateSettingRequest;
import com.smarttransit.system.dto.UpdateSettingRequest;
import com.smarttransit.system.service.SystemSettingService;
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
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class SystemSettingsAndAuditIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private SystemSettingService systemSettingService;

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
    void testGetAllSettings() throws Exception {
        mockMvc.perform(get("/api/v1/admin/settings")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(11))))
                .andExpect(jsonPath("$.data[*].settingKey", hasItem("gps.update.interval.moving")))
                .andExpect(jsonPath("$.data[*].settingKey", hasItem("bus.speed.limit.kmh")));
    }

    @Test
    void testGetSettingByKey() throws Exception {
        mockMvc.perform(get("/api/v1/admin/settings/bus.speed.limit.kmh")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.settingKey", is("bus.speed.limit.kmh")))
                .andExpect(jsonPath("$.data.dataType", is("INTEGER")));
    }

    @Test
    void testUpdateSettingSuccessAndAuditLogGenerated() throws Exception {
        UpdateSettingRequest updateRequest = new UpdateSettingRequest("70", "Updated maximum speed limit");

        mockMvc.perform(put("/api/v1/admin/settings/bus.speed.limit.kmh")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.settingValue", is("70")));

        // Verify typed service getter reflects new value
        int updatedValue = systemSettingService.getIntValue("bus.speed.limit.kmh", 0);
        assertEquals(70, updatedValue);

        // Verify audit log was recorded
        mockMvc.perform(get("/api/v1/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("entityType", "SYSTEM_SETTING")
                        .param("action", "UPDATE_SETTING"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.content", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.content[0].action", is("UPDATE_SETTING")))
                .andExpect(jsonPath("$.data.content[0].entityId", is("bus.speed.limit.kmh")));
    }

    @Test
    void testUpdateSettingValidationFailure() throws Exception {
        UpdateSettingRequest invalidRequest = new UpdateSettingRequest("invalid_integer_string", "Should fail validation");

        mockMvc.perform(put("/api/v1/admin/settings/bus.speed.limit.kmh")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    void testCreateCustomSettingAndRetrieveAuditLogById() throws Exception {
        long ts = System.currentTimeMillis();
        String customKey = "test.feature.flag." + ts;

        CreateSettingRequest createReq = new CreateSettingRequest(
                customKey,
                "true",
                SettingDataType.BOOLEAN,
                "Temporary integration test boolean flag"
        );

        String createRes = mockMvc.perform(post("/api/v1/admin/settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.settingKey", is(customKey)))
                .andExpect(jsonPath("$.data.settingValue", is("true")))
                .andReturn().getResponse().getContentAsString();

        // Verify service boolean getter
        boolean isFlagActive = systemSettingService.getBooleanValue(customKey, false);
        assertTrue(isFlagActive);

        // Fetch audit logs for CREATE_SETTING
        String auditLogsRes = mockMvc.perform(get("/api/v1/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("action", "CREATE_SETTING"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.content", hasSize(greaterThanOrEqualTo(1))))
                .andReturn().getResponse().getContentAsString();

        long logId = objectMapper.readTree(auditLogsRes).path("data").path("content").get(0).path("id").asLong();

        // Fetch single audit log by ID
        mockMvc.perform(get("/api/v1/admin/audit-logs/" + logId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.id", is((int) logId)));
    }

    @Test
    void testUnauthorizedAccessBlocked() throws Exception {
        mockMvc.perform(get("/api/v1/admin/settings"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/audit-logs"))
                .andExpect(status().isForbidden());
    }
}
