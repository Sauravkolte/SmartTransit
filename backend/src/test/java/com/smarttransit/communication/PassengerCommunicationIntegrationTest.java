package com.smarttransit.communication;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.auth.dto.RegisterRequest;
import com.smarttransit.bus.dto.CreateBusRequest;
import com.smarttransit.communication.dto.AddFavoriteRequest;
import com.smarttransit.communication.dto.CreateFeedbackRequest;
import com.smarttransit.communication.dto.CreateNotificationRequest;
import com.smarttransit.communication.service.NotificationService;
import com.smarttransit.entity.*;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.route.dto.CreateRouteRequest;
import com.smarttransit.stop.dto.CreateStopRequest;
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
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class PassengerCommunicationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private NotificationService notificationService;

    private String adminToken;
    private String passengerToken;
    private UUID passengerId;
    private UUID routeId;
    private UUID busId;
    private UUID stopId;

    @BeforeEach
    void setUp() throws Exception {
        // Ensure admin has valid password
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

        // 2. Register & login passenger
        long ts = System.currentTimeMillis();
        String passEmail = "passenger_" + ts + "@smarttransit.com";
        String passPhone = "+91" + (ts % 10000000000L);
        RegisterRequest registerReq = new RegisterRequest("Test Comm Passenger", passEmail, "SecretPass123", passPhone);
        String regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        passengerId = UUID.fromString(objectMapper.readTree(regRes).path("data").path("userId").asText());
        passengerToken = objectMapper.readTree(regRes).path("data").path("accessToken").asText();

        // 3. Create Route
        CreateRouteRequest routeReq = new CreateRouteRequest();
        routeReq.setRouteNumber("COMM-R-" + (ts % 10000));
        routeReq.setRouteName("Central to Airport Comm");
        routeReq.setSource("Central Station");
        routeReq.setDestination("Airport Terminal 2");
        routeReq.setDistanceKm(new BigDecimal("18.5"));
        routeReq.setEstimatedDurationMinutes(40);
        String routeRes = mockMvc.perform(post("/api/v1/admin/routes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(routeReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        routeId = UUID.fromString(objectMapper.readTree(routeRes).path("data").path("id").asText());

        // 4. Create Bus
        CreateBusRequest busReq = new CreateBusRequest();
        busReq.setRegistrationNumber("MH-12-CM-" + (ts % 10000));
        busReq.setBusNumber("BUS-CM-" + (ts % 10000));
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

        // 5. Create Stop
        CreateStopRequest stopReq = new CreateStopRequest();
        stopReq.setStopName("Comm Stop " + (ts % 10000));
        stopReq.setStopCode("CS-" + (ts % 10000));
        stopReq.setLatitude(new BigDecimal("18.5204300"));
        stopReq.setLongitude(new BigDecimal("73.8567400"));
        stopReq.setAddress("MG Road Transit Point");
        String stopRes = mockMvc.perform(post("/api/v1/admin/stops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(stopReq)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        stopId = UUID.fromString(objectMapper.readTree(stopRes).path("data").path("id").asText());
    }

    @Test
    void testPassengerFavoritesLifecycle() throws Exception {
        // 1. Add route to favorites
        AddFavoriteRequest favRoute = new AddFavoriteRequest(FavoriteEntityType.ROUTE, routeId);
        mockMvc.perform(post("/api/v1/passenger/favorites")
                        .header("Authorization", "Bearer " + passengerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(favRoute)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.entityType").value("ROUTE"))
                .andExpect(jsonPath("$.data.entityId").value(routeId.toString()))
                .andExpect(jsonPath("$.data.entityName").value(containsString("Central to Airport Comm")));

        // 2. Add bus to favorites
        AddFavoriteRequest favBus = new AddFavoriteRequest(FavoriteEntityType.BUS, busId);
        String busFavRes = mockMvc.perform(post("/api/v1/passenger/favorites")
                        .header("Authorization", "Bearer " + passengerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(favBus)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.entityType").value("BUS"))
                .andReturn().getResponse().getContentAsString();
        String busFavId = objectMapper.readTree(busFavRes).path("data").path("id").asText();

        // 3. Add stop to favorites
        AddFavoriteRequest favStop = new AddFavoriteRequest(FavoriteEntityType.STOP, stopId);
        mockMvc.perform(post("/api/v1/passenger/favorites")
                        .header("Authorization", "Bearer " + passengerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(favStop)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.entityType").value("STOP"));

        // 4. Retrieve favorites list
        mockMvc.perform(get("/api/v1/passenger/favorites")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(3)));

        // 5. Remove bus favorite by ID
        mockMvc.perform(delete("/api/v1/passenger/favorites/" + busFavId)
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // 6. Verify count is now 2
        mockMvc.perform(get("/api/v1/passenger/favorites")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));
    }

    @Test
    void testPassengerNotificationsLifecycle() throws Exception {
        // 1. Send two notifications to passenger
        CreateNotificationRequest req1 = new CreateNotificationRequest(
                passengerId, "Trip Reminder", "Your bus arrives in 5 minutes", NotificationType.TRIP_UPDATE, "BUS", busId);
        notificationService.sendNotification(passengerId, req1);

        CreateNotificationRequest req2 = new CreateNotificationRequest(
                passengerId, "Service Advisory", "Route Comm-R is experiencing light traffic", NotificationType.INFO, "ROUTE", routeId);
        notificationService.sendNotification(passengerId, req2);

        // 2. Check unread count = 2
        mockMvc.perform(get("/api/v1/passenger/notifications/unread/count")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.unreadCount").value(2));

        // 3. Get all notifications
        String notifsRes = mockMvc.perform(get("/api/v1/passenger/notifications")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andReturn().getResponse().getContentAsString();

        String firstNotifId = objectMapper.readTree(notifsRes).path("data").get(0).path("id").asText();

        // 4. Mark single notification as read
        mockMvc.perform(patch("/api/v1/passenger/notifications/" + firstNotifId + "/read")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.read").value(true));

        // 5. Check unread count = 1
        mockMvc.perform(get("/api/v1/passenger/notifications/unread/count")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(1));

        // 6. Mark all as read
        mockMvc.perform(post("/api/v1/passenger/notifications/read-all")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // 7. Check unread count = 0
        mockMvc.perform(get("/api/v1/passenger/notifications/unread/count")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(0));
    }

    @Test
    void testPassengerFeedbackAndAdminReview() throws Exception {
        // 1. Submit rating & feedback on bus
        CreateFeedbackRequest fbReq = new CreateFeedbackRequest();
        fbReq.setBusId(busId);
        fbReq.setRating(5);
        fbReq.setComment("Extremely smooth ride, very clean and comfortable!");

        mockMvc.perform(post("/api/v1/passenger/feedback")
                        .header("Authorization", "Bearer " + passengerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(fbReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.rating").value(5))
                .andExpect(jsonPath("$.data.comment").value("Extremely smooth ride, very clean and comfortable!"))
                .andExpect(jsonPath("$.data.passengerName").value("Test Comm Passenger"));

        // 2. Passenger views own feedback history
        mockMvc.perform(get("/api/v1/passenger/feedback/my-feedback")
                        .header("Authorization", "Bearer " + passengerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].rating").value(5));

        // 3. Admin views feedback for this bus
        mockMvc.perform(get("/api/v1/admin/feedback/bus/" + busId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(1)));

        // 4. Admin checks rating summary for bus
        mockMvc.perform(get("/api/v1/admin/feedback/bus/" + busId + "/summary")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.averageRating").value(5.0))
                .andExpect(jsonPath("$.data.totalRatings").value(1));
    }
}
