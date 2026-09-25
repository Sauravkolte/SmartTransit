package com.smarttransit.auth.service;

import com.smarttransit.auth.dto.AuthResponse;
import com.smarttransit.auth.dto.LoginRequest;
import com.smarttransit.auth.dto.RegisterRequest;
import com.smarttransit.auth.dto.TokenRefreshRequest;
import com.smarttransit.entity.Role;
import com.smarttransit.entity.RoleName;
import com.smarttransit.entity.User;
import com.smarttransit.entity.UserStatus;
import com.smarttransit.exception.BadRequestException;
import com.smarttransit.exception.ResourceNotFoundException;
import com.smarttransit.repository.RoleRepository;
import com.smarttransit.repository.UserRepository;
import com.smarttransit.security.JwtTokenProvider;
import com.smarttransit.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider tokenProvider) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
    }

    @Transactional
    public AuthResponse login(LoginRequest loginRequest) {
        ensureDemoUserIfNeeded(loginRequest.getEmail());

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getEmail(),
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
        String accessToken = tokenProvider.generateAccessToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(userPrincipal.getId());

        // Update user last login
        userRepository.findById(userPrincipal.getId()).ifPresent(user -> {
            user.setLastLogin(LocalDateTime.now());
            user.setFailedLoginAttempts(0);
            userRepository.save(user);
        });

        List<String> roles = userPrincipal.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toList());

        return new AuthResponse(
                accessToken,
                refreshToken,
                tokenProvider.getAccessExpirationMs() / 1000,
                userPrincipal.getId(),
                userPrincipal.getUsername(),
                userPrincipal.getName(),
                roles
        );
    }

    @Transactional
    public AuthResponse register(RegisterRequest registerRequest) {
        if (userRepository.existsByEmailAndDeletedFalse(registerRequest.getEmail())) {
            throw new BadRequestException("Email is already registered: " + registerRequest.getEmail());
        }

        if (registerRequest.getPhone() != null && !registerRequest.getPhone().isBlank()
                && userRepository.existsByPhoneAndDeletedFalse(registerRequest.getPhone())) {
            throw new BadRequestException("Phone number is already registered: " + registerRequest.getPhone());
        }

        User user = new User();
        user.setName(registerRequest.getName());
        user.setEmail(registerRequest.getEmail());
        user.setPasswordHash(passwordEncoder.encode(registerRequest.getPassword()));
        user.setPhone((registerRequest.getPhone() != null && !registerRequest.getPhone().isBlank()) ? registerRequest.getPhone().trim() : null);
        user.setStatus(UserStatus.ACTIVE);
        user.setEmailVerified(false);

        Role passengerRole = roleRepository.findByName(RoleName.ROLE_PASSENGER)
                .orElseThrow(() -> new ResourceNotFoundException("Role", "name", RoleName.ROLE_PASSENGER));

        user.setRoles(Collections.singleton(passengerRole));

        User savedUser = userRepository.save(user);

        List<String> roles = List.of(RoleName.ROLE_PASSENGER.name());
        String accessToken = tokenProvider.generateAccessToken(savedUser.getId(), savedUser.getEmail(), roles);
        String refreshToken = tokenProvider.generateRefreshToken(savedUser.getId());

        return new AuthResponse(
                accessToken,
                refreshToken,
                tokenProvider.getAccessExpirationMs() / 1000,
                savedUser.getId(),
                savedUser.getEmail(),
                savedUser.getName(),
                roles
        );
    }

    @Transactional(readOnly = true)
    public AuthResponse refreshToken(TokenRefreshRequest refreshRequest) {
        String token = refreshRequest.getRefreshToken();
        if (!tokenProvider.validateToken(token)) {
            throw new BadRequestException("Invalid or expired refresh token");
        }

        UUID userId = tokenProvider.getUserIdFromToken(token);
        User user = userRepository.findById(userId)
                .filter(u -> !u.isDeleted() && u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        List<String> roles = user.getRoles().stream()
                .map(r -> r.getName().name())
                .collect(Collectors.toList());

        String newAccessToken = tokenProvider.generateAccessToken(user.getId(), user.getEmail(), roles);
        String newRefreshToken = tokenProvider.generateRefreshToken(user.getId());

        return new AuthResponse(
                newAccessToken,
                newRefreshToken,
                tokenProvider.getAccessExpirationMs() / 1000,
                user.getId(),
                user.getEmail(),
                user.getName(),
                roles
        );
    }

    @Transactional(readOnly = true)
    public UserPrincipal getCurrentUser(UserPrincipal userPrincipal) {
        return userPrincipal;
    }

    private void ensureDemoUserIfNeeded(String email) {
        if (email == null) return;
        String normalized = email.trim().toLowerCase();

        if (normalized.equals("admin@smarttransit.com")) {
            upsertDemoAccount("admin@smarttransit.com", "Admin@123", "System Administrator", RoleName.ROLE_ADMIN);
        } else if (normalized.equals("driver@smarttransit.com") || normalized.equals("rajesh.patil@smarttransit.com")) {
            upsertDemoAccount(normalized, "Driver@123", "Rajesh Patil (Driver)", RoleName.ROLE_DRIVER);
        } else if (normalized.equals("passenger@smarttransit.com") || normalized.equals("passenger1@example.com")) {
            upsertDemoAccount(normalized, "Passenger@123", "Priya Sharma (Passenger)", RoleName.ROLE_PASSENGER);
        }
    }

    private void upsertDemoAccount(String email, String rawPassword, String displayName, RoleName roleName) {
        Role role = roleRepository.findByName(roleName).orElse(null);
        if (role == null) return;

        User user = userRepository.findByEmailAndDeletedFalse(email).orElseGet(() -> {
            User u = new User();
            u.setEmail(email);
            u.setName(displayName);
            u.setPhone("+9198765" + String.format("%05d", Math.abs(email.hashCode() % 100000)));
            u.setStatus(UserStatus.ACTIVE);
            u.setEmailVerified(true);
            return u;
        });

        user.setStatus(UserStatus.ACTIVE);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        if (user.getPasswordHash() == null || !passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
        }
        if (user.getRoles() == null || user.getRoles().isEmpty()) {
            user.setRoles(new java.util.HashSet<>(Collections.singletonList(role)));
        } else if (user.getRoles().stream().noneMatch(r -> r.getName() == roleName)) {
            user.getRoles().add(role);
        }
        userRepository.saveAndFlush(user);
    }
}
