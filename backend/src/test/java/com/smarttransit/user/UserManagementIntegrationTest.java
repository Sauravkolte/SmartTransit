package com.smarttransit.user;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.entity.UserStatus;
import com.smarttransit.user.dto.CreateUserRequest;
import com.smarttransit.user.dto.UpdatePassengerProfileRequest;
import com.smarttransit.user.dto.UpdateUserRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;
import java.util.Set;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class UserManagementIntegrationTest {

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
    void testAdminGetUsersPagination() throws Exception {
        mockMvc.perform(get("/api/v1/admin/users?page=0&size=5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content").isArray())
                .andExpect(jsonPath("$.data.pageSize").value(5));
    }

    @Test
    void testAdminCreateUpdateAndDeleteUser() throws Exception {
        String uniqueEmail = "user_mgmt_" + System.currentTimeMillis() + "@smarttransit.com";
        CreateUserRequest createRequest = new CreateUserRequest();
        createRequest.setName("Test Driver Operator");
        createRequest.setEmail(uniqueEmail);
        createRequest.setPassword("DriverPass123");
        createRequest.setPhone("+91" + (System.currentTimeMillis() % 10000000000L));
        createRequest.setRoles(Set.of("ROLE_DRIVER"));

        // 1. Create User
        String createResponse = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value(uniqueEmail))
                .andReturn().getResponse().getContentAsString();

        String userId = objectMapper.readTree(createResponse).path("data").path("id").asText();

        // 2. Update User Status
        mockMvc.perform(patch("/api/v1/admin/users/" + userId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SUSPENDED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUSPENDED"));

        // 3. Update User Name
        UpdateUserRequest updateRequest = new UpdateUserRequest();
        updateRequest.setName("Updated Driver Name");
        mockMvc.perform(put("/api/v1/admin/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Updated Driver Name"));

        // 4. Soft Delete User
        mockMvc.perform(delete("/api/v1/admin/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 5. Verify lookup fails with 404 (soft deleted)
        mockMvc.perform(get("/api/v1/admin/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void testPassengerProfileUpdate() throws Exception {
        // Register passenger
        String passengerEmail = "pass_pref_" + System.currentTimeMillis() + "@smarttransit.com";
        String registerContent = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Passenger Pref",
                                "email", passengerEmail,
                                "password", "PassWord123"
                        ))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        String passToken = objectMapper.readTree(registerContent).path("data").path("accessToken").asText();

        // Update profile
        UpdatePassengerProfileRequest updateReq = new UpdatePassengerProfileRequest();
        updateReq.setPreferredLanguage("mr");
        updateReq.setNotificationEnabled(false);
        updateReq.setFcmToken("fcm_token_sample_12345");

        mockMvc.perform(put("/api/v1/passenger/profile")
                        .header("Authorization", "Bearer " + passToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.preferredLanguage").value("mr"))
                .andExpect(jsonPath("$.data.notificationEnabled").value(false))
                .andExpect(jsonPath("$.data.fcmToken").value("fcm_token_sample_12345"));
    }
}
