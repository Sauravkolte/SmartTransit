package com.smarttransit.notification.service;

import com.smarttransit.entity.User;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.notification.model.SmsMessage;
import com.smarttransit.notification.model.SmsResult;
import com.smarttransit.notification.provider.SmsProvider;
import com.smarttransit.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional
public class SmsNotificationService {

    private static final Logger log = LoggerFactory.getLogger(SmsNotificationService.class);

    private final SmsProvider smsProvider;
    private final UserRepository userRepository;

    public SmsNotificationService(SmsProvider smsProvider, UserRepository userRepository) {
        this.smsProvider = smsProvider;
        this.userRepository = userRepository;
    }

    public SmsResult sendSmsToPhone(String phoneNumber, String message, String messageType) {
        if (phoneNumber == null || phoneNumber.isBlank()) {
            return SmsResult.failure("UNKNOWN", "Phone number is empty");
        }
        SmsMessage sms = new SmsMessage(phoneNumber, message, messageType != null ? messageType : "ALERT");
        return smsProvider.sendSms(sms);
    }

    public SmsResult sendSmsToUser(UUID userId, String message, String messageType) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        if (user.getPhone() == null || user.getPhone().isBlank()) {
            log.warn("Cannot send SMS: User {} does not have a registered phone number", userId);
            return SmsResult.failure(userId.toString(), "User does not have a registered phone number");
        }

        return sendSmsToPhone(user.getPhone(), message, messageType);
    }
}
