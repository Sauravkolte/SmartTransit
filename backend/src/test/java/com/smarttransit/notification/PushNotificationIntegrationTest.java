package com.smarttransit.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.auth.dto.RegisterRequest;
import com.smarttransit.entity.NotificationType;
import com.smarttransit.entity.Passenger;
import com.smarttransit.notification.dto.RegisterDeviceTokenRequest;
import com.smarttransit.notification.dto.SendPushRequest;
import com.smarttransit.notification.dto.SendSmsRequest;
import com.smarttransit.notification.dto.UnifiedNotificationRequest;
import com.smarttransit.notification.model.NotificationChannel;
import com.smarttransit.notification.provider.MockPushNotificationProvider;
import com.smarttransit.notification.provider.MockSmsProvider;
import com.smarttransit.repository.NotificationRepository;
import com.smarttransit.repository.PassengerRepository;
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

import java.util.EnumSet;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class PushNotificationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PassengerRepository passengerRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private MockPushNotificationProvider mockPushProvider;

    @Autowired
    private MockSmsProvider mockSmsProvider;

    @Autowired
    private com.smarttransit.notification.service.PushNotificationService pushNotificationService;

    private String adminToken;
    private String passengerToken;
    private UUID passengerId;
    private String passengerPhone;

    @BeforeEach
    void setUp() throws Exception {
        mockPushProvider.clear();
        mockSmsProvider.clear();

        // 1. Ensure admin account password is valid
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

        // 2. Register passenger
        long ts = System.currentTimeMillis();
        String passEmail = "passenger_push_" + ts + "@smarttransit.com";
        passengerPhone = "+91" + (ts % 10000000000L);
        RegisterRequest registerReq = new RegisterRequest("Push Test Passenger", passEmail, "SecretPass123", passengerPhone);
        String regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        passengerId = UUID.fromString(objectMapper.readTree(regRes).path("data").path("userId").asText());
        passengerToken = objectMapper.readTree(regRes).path("data").path("accessToken").asText();
    }

    @Test
    void testPassengerDeviceTokenRegistrationAndPush() throws Exception {
        // 1. Passenger registers device token
        String testFcmToken = "fcm_token_sample_" + UUID.randomUUID();
        RegisterDeviceTokenRequest tokenReq = new RegisterDeviceTokenRequest(testFcmToken, "ANDROID");

        mockMvc.perform(post("/api/v1/passenger/device-token")
                        .header("Authorization", "Bearer " + passengerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tokenReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // 2. Verify passenger entity has saved the FCM token
        Optional<Passenger> passengerOpt = passengerRepository.findByUserId(passengerId);
        assertTrue(passengerOpt.isPresent());
        assertEquals(testFcmToken, passengerOpt.get().getFcmToken());

        // 3. Admin dispatches targeted push notification to user
        SendPushRequest pushReq = new SendPushRequest("Bus Arriving!", "Bus 102 will arrive in 3 minutes.");
        pushReq.setUserId(passengerId);
        pushReq.setData(Map.of("busId", "bus-123", "stopId", "stop-456"));

        mockMvc.perform(post("/api/v1/admin/notifications/dispatch/push")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pushReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.success").value(true))
                .andExpect(jsonPath("$.data.recipient").value(testFcmToken));

        // 4. Verify recorded in mock provider
        assertEquals(1, mockPushProvider.getDispatchedMessages().size());
        assertEquals("Bus Arriving!", mockPushProvider.getDispatchedMessages().get(0).getTitle());
        assertEquals(testFcmToken, mockPushProvider.getDispatchedMessages().get(0).getTargetToken());
    }

    @Test
    void testTopicPushNotificationDispatch() throws Exception {
        SendPushRequest topicPushReq = new SendPushRequest("Route Detour", "Route 42 detour due to road construction.");
        topicPushReq.setTopic("route_42_alerts");

        mockMvc.perform(post("/api/v1/admin/notifications/dispatch/push")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(topicPushReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.recipient").value("topic:route_42_alerts"));

        assertEquals(1, mockPushProvider.getDispatchedMessages().size());
        assertEquals("route_42_alerts", mockPushProvider.getDispatchedMessages().get(0).getTopic());
    }

    @Test
    void testSmsNotificationDispatch() throws Exception {
        // 1. Send SMS by user ID
        SendSmsRequest userSmsReq = new SendSmsRequest(null, "Your bus OTP is 492019");
        userSmsReq.setUserId(passengerId);
        userSmsReq.setMessageType("OTP");

        mockMvc.perform(post("/api/v1/admin/notifications/dispatch/sms")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(userSmsReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.recipientPhone").value(passengerPhone));

        // 2. Send direct SMS by phone number
        SendSmsRequest directPhoneReq = new SendSmsRequest("+919876543210", "Emergency Alert: System-wide transit test");
        directPhoneReq.setMessageType("ALERT");

        mockMvc.perform(post("/api/v1/admin/notifications/dispatch/sms")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(directPhoneReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.recipientPhone").value("+919876543210"));

        assertEquals(2, mockSmsProvider.getDispatchedMessages().size());
    }

    @Test
    void testUnifiedMultiChannelDispatch() throws Exception {
        // 1. Register device token for passenger
        String fcmToken = "fcm_unified_" + UUID.randomUUID();
        pushNotificationService.registerPassengerDeviceToken(passengerId, fcmToken);

        // 2. Trigger unified dispatch (In-App + WebSocket + Push + SMS)
        UnifiedNotificationRequest req = new UnifiedNotificationRequest(
                passengerId, "Emergency Service Alert", "All transit on Route 10 is temporarily halted due to flooding.");
        req.setType(NotificationType.EMERGENCY);
        req.setChannels(EnumSet.allOf(NotificationChannel.class));

        mockMvc.perform(post("/api/v1/admin/notifications/dispatch/unified")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.inApp").exists())
                .andExpect(jsonPath("$.data.push").exists())
                .andExpect(jsonPath("$.data.sms").exists());

        // 3. Verify in DB
        assertFalse(notificationRepository.findByUserIdOrderByCreatedAtDesc(passengerId).isEmpty());

        // 4. Verify in Push provider
        assertEquals(1, mockPushProvider.getDispatchedMessages().size());
        assertEquals("Emergency Service Alert", mockPushProvider.getDispatchedMessages().get(0).getTitle());

        // 5. Verify in SMS provider
        assertEquals(1, mockSmsProvider.getDispatchedMessages().size());
        assertTrue(mockSmsProvider.getDispatchedMessages().get(0).getMessage().contains("flooding"));
    }
}
