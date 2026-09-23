package com.smarttransit.notification.service;

import com.smarttransit.entity.Driver;
import com.smarttransit.entity.Passenger;
import com.smarttransit.entity.User;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.notification.model.PushMessage;
import com.smarttransit.notification.model.PushResult;
import com.smarttransit.notification.provider.PushNotificationProvider;
import com.smarttransit.repository.DriverRepository;
import com.smarttransit.repository.PassengerRepository;
import com.smarttransit.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@Transactional
public class PushNotificationService {

    private static final Logger log = LoggerFactory.getLogger(PushNotificationService.class);

    private final PushNotificationProvider pushProvider;
    private final PassengerRepository passengerRepository;
    private final DriverRepository driverRepository;
    private final UserRepository userRepository;

    public PushNotificationService(PushNotificationProvider pushProvider,
                                   PassengerRepository passengerRepository,
                                   DriverRepository driverRepository,
                                   UserRepository userRepository) {
        this.pushProvider = pushProvider;
        this.passengerRepository = passengerRepository;
        this.driverRepository = driverRepository;
        this.userRepository = userRepository;
    }

    public PushResult sendToToken(String token, String title, String body, Map<String, String> data) {
        PushMessage message = new PushMessage(token, title, body, data);
        return pushProvider.sendToToken(message);
    }

    public PushResult sendToTopic(String topic, String title, String body, Map<String, String> data) {
        PushMessage message = PushMessage.forTopic(topic, title, body, data);
        return pushProvider.sendToTopic(topic, message);
    }

    public List<PushResult> sendMulticast(List<String> tokens, String title, String body, Map<String, String> data) {
        PushMessage message = new PushMessage(null, title, body, data);
        return pushProvider.sendMulticast(tokens, message);
    }

    public PushResult sendToUser(UUID userId, String title, String body, Map<String, String> data) {
        String token = resolveDeviceTokenForUser(userId);
        if (token == null || token.isBlank()) {
            log.warn("Cannot send push notification: User {} does not have a registered FCM token", userId);
            return PushResult.failure(userId.toString(), "No active FCM token found for user");
        }

        PushMessage message = new PushMessage(token, title, body, data);
        return pushProvider.sendToToken(message);
    }

    public void registerPassengerDeviceToken(UUID userId, String token) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        Passenger passenger = passengerRepository.findByUserId(userId)
                .orElseGet(() -> {
                    Passenger p = new Passenger(user);
                    return p;
                });

        passenger.setFcmToken(token);
        passengerRepository.save(passenger);
        log.info("Registered mobile FCM device token for passenger {}", userId);
    }

    public void registerDriverDeviceToken(UUID userId, String token) {
        Driver driver = driverRepository.findByUserIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver not found for user: " + userId));

        driver.setFcmToken(token);
        driverRepository.save(driver);
        log.info("Registered mobile FCM device token for driver {}", driver.getId());
    }

    @Transactional(readOnly = true)
    public String resolveDeviceTokenForUser(UUID userId) {
        Optional<Passenger> passenger = passengerRepository.findByUserId(userId);
        if (passenger.isPresent() && passenger.get().getFcmToken() != null && !passenger.get().getFcmToken().isBlank()) {
            if (passenger.get().isNotificationEnabled()) {
                return passenger.get().getFcmToken();
            } else {
                log.info("Passenger {} has disabled notifications", userId);
                return null;
            }
        }

        Optional<Driver> driver = driverRepository.findByUserIdAndDeletedFalse(userId);
        if (driver.isPresent() && driver.get().getFcmToken() != null && !driver.get().getFcmToken().isBlank()) {
            return driver.get().getFcmToken();
        }

        return null;
    }
}
