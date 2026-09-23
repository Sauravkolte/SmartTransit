package com.smarttransit.user.service;

import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.*;
import com.smarttransit.exception.BadRequestException;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.PassengerRepository;
import com.smarttransit.repository.RoleRepository;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.user.dto.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PassengerRepository passengerRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       PassengerRepository passengerRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passengerRepository = passengerRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserResponse> getAllUsers(Pageable pageable) {
        Page<User> page = userRepository.findByDeletedFalse(pageable);
        return PagedResponse.of(page.map(UserResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserResponse> getUsersByStatus(UserStatus status, Pageable pageable) {
        Page<User> page = userRepository.findByStatusAndDeletedFalse(status, pageable);
        return PagedResponse.of(page.map(UserResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserResponse> searchUsers(String query, Pageable pageable) {
        Page<User> page = userRepository.searchUsers(query, pageable);
        return PagedResponse.of(page.map(UserResponse::fromEntity));
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID id) {
        User user = findActiveUser(id);
        return UserResponse.fromEntity(user);
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByEmailAndDeletedFalse(request.getEmail())) {
            throw new BadRequestException("Email is already registered: " + request.getEmail());
        }

        if (request.getPhone() != null && !request.getPhone().isBlank()
                && userRepository.existsByPhoneAndDeletedFalse(request.getPhone())) {
            throw new BadRequestException("Phone number is already registered: " + request.getPhone());
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setPhone(request.getPhone());
        user.setStatus(request.getStatus() != null ? request.getStatus() : UserStatus.ACTIVE);
        user.setEmailVerified(false);

        Set<Role> roles = new HashSet<>();
        if (request.getRoles() != null && !request.getRoles().isEmpty()) {
            for (String roleStr : request.getRoles()) {
                RoleName roleName = parseRoleName(roleStr);
                Role role = roleRepository.findByName(roleName)
                        .orElseThrow(() -> new ResourceNotFoundException("Role", "name", roleName));
                roles.add(role);
            }
        } else {
            Role defaultRole = roleRepository.findByName(RoleName.ROLE_PASSENGER)
                    .orElseThrow(() -> new ResourceNotFoundException("Role", "name", RoleName.ROLE_PASSENGER));
            roles.add(defaultRole);
        }
        user.setRoles(roles);

        User savedUser = userRepository.save(user);

        // If passenger role assigned, ensure passenger profile exists
        if (roles.stream().anyMatch(r -> r.getName() == RoleName.ROLE_PASSENGER)) {
            passengerRepository.findByUserId(savedUser.getId())
                    .orElseGet(() -> passengerRepository.save(new Passenger(savedUser)));
        }

        return UserResponse.fromEntity(savedUser);
    }

    @Transactional
    public UserResponse updateUser(UUID id, UpdateUserRequest request) {
        User user = findActiveUser(id);

        if (request.getName() != null && !request.getName().isBlank()) {
            user.setName(request.getName());
        }

        if (request.getPhone() != null && !request.getPhone().isBlank() && !request.getPhone().equals(user.getPhone())) {
            if (userRepository.existsByPhoneAndDeletedFalse(request.getPhone())) {
                throw new BadRequestException("Phone number is already in use: " + request.getPhone());
            }
            user.setPhone(request.getPhone());
        }

        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl());
        }

        if (request.getStatus() != null) {
            user.setStatus(request.getStatus());
        }

        if (request.getRoles() != null && !request.getRoles().isEmpty()) {
            Set<Role> updatedRoles = new HashSet<>();
            for (String roleStr : request.getRoles()) {
                RoleName roleName = parseRoleName(roleStr);
                Role role = roleRepository.findByName(roleName)
                        .orElseThrow(() -> new ResourceNotFoundException("Role", "name", roleName));
                updatedRoles.add(role);
            }
            user.setRoles(updatedRoles);
        }

        return UserResponse.fromEntity(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(UUID id) {
        User user = findActiveUser(id);
        user.setDeleted(true);
        user.setDeletedAt(LocalDateTime.now());
        user.setStatus(UserStatus.INACTIVE);
        userRepository.save(user);
    }

    @Transactional
    public UserResponse updateUserStatus(UUID id, UserStatus status) {
        User user = findActiveUser(id);
        user.setStatus(status);
        return UserResponse.fromEntity(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public PassengerProfileResponse getPassengerProfile(UUID userId) {
        User user = findActiveUser(userId);
        Passenger passenger = passengerRepository.findByUserId(userId)
                .orElseGet(() -> passengerRepository.save(new Passenger(user)));

        PassengerProfileResponse response = new PassengerProfileResponse();
        response.setPassengerId(passenger.getId());
        response.setUserId(user.getId());
        response.setName(user.getName());
        response.setEmail(user.getEmail());
        response.setPhone(user.getPhone());
        response.setPreferredLanguage(passenger.getPreferredLanguage());
        response.setNotificationEnabled(passenger.isNotificationEnabled());
        response.setFcmToken(passenger.getFcmToken());
        return response;
    }

    @Transactional
    public PassengerProfileResponse updatePassengerProfile(UUID userId, UpdatePassengerProfileRequest request) {
        User user = findActiveUser(userId);
        Passenger passenger = passengerRepository.findByUserId(userId)
                .orElseGet(() -> passengerRepository.save(new Passenger(user)));

        if (request.getName() != null && !request.getName().isBlank()) {
            user.setName(request.getName());
        }
        if (request.getPhone() != null && !request.getPhone().isBlank() && !request.getPhone().equals(user.getPhone())) {
            if (userRepository.existsByPhoneAndDeletedFalse(request.getPhone())) {
                throw new BadRequestException("Phone is already in use: " + request.getPhone());
            }
            user.setPhone(request.getPhone());
        }
        userRepository.save(user);

        if (request.getPreferredLanguage() != null) {
            passenger.setPreferredLanguage(request.getPreferredLanguage());
        }
        if (request.getNotificationEnabled() != null) {
            passenger.setNotificationEnabled(request.getNotificationEnabled());
        }
        if (request.getFcmToken() != null) {
            passenger.setFcmToken(request.getFcmToken());
        }
        Passenger savedPassenger = passengerRepository.save(passenger);

        PassengerProfileResponse response = new PassengerProfileResponse();
        response.setPassengerId(savedPassenger.getId());
        response.setUserId(user.getId());
        response.setName(user.getName());
        response.setEmail(user.getEmail());
        response.setPhone(user.getPhone());
        response.setPreferredLanguage(savedPassenger.getPreferredLanguage());
        response.setNotificationEnabled(savedPassenger.isNotificationEnabled());
        response.setFcmToken(savedPassenger.getFcmToken());
        return response;
    }

    private User findActiveUser(UUID id) {
        return userRepository.findById(id)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
    }

    private RoleName parseRoleName(String roleStr) {
        String normalized = roleStr.startsWith("ROLE_") ? roleStr : "ROLE_" + roleStr;
        try {
            return RoleName.valueOf(normalized.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid role specified: " + roleStr);
        }
    }
}
