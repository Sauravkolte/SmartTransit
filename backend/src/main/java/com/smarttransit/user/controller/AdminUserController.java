package com.smarttransit.user.controller;

import com.smarttransit.common.response.ApiResponse;
import com.smarttransit.common.response.PagedResponse;
import com.smarttransit.entity.UserStatus;
import com.smarttransit.user.dto.CreateUserRequest;
import com.smarttransit.user.dto.UpdateUserRequest;
import com.smarttransit.user.dto.UserResponse;
import com.smarttransit.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/users")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
@Tag(name = "Admin User Management", description = "Endpoints for managing users, roles, statuses, and accounts")
public class AdminUserController {

    private final UserService userService;

    public AdminUserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @Operation(summary = "Get paginated users", description = "Returns a paginated list of active users with optional search or status filtering")
    public ApiResponse<PagedResponse<UserResponse>> getUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PagedResponse<UserResponse> response;
        if (search != null && !search.isBlank()) {
            response = userService.searchUsers(search, pageable);
        } else if (status != null) {
            response = userService.getUsersByStatus(status, pageable);
        } else {
            response = userService.getAllUsers(pageable);
        }

        return ApiResponse.success("Users retrieved", response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get user by ID", description = "Retrieves user details by user ID")
    public ApiResponse<UserResponse> getUserById(@PathVariable UUID id) {
        UserResponse response = userService.getUserById(id);
        return ApiResponse.success("User retrieved", response);
    }

    @PostMapping
    @Operation(summary = "Create user", description = "Provisions a new user with specific roles and status")
    public ApiResponse<UserResponse> createUser(@Valid @RequestBody CreateUserRequest request) {
        UserResponse response = userService.createUser(request);
        return ApiResponse.success("User created successfully", response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update user", description = "Updates user fields, status, or assigned roles")
    public ApiResponse<UserResponse> updateUser(@PathVariable UUID id, @RequestBody UpdateUserRequest request) {
        UserResponse response = userService.updateUser(id, request);
        return ApiResponse.success("User updated successfully", response);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update user status", description = "Updates the account status (ACTIVE, INACTIVE, SUSPENDED, PENDING)")
    public ApiResponse<UserResponse> updateUserStatus(@PathVariable UUID id, @RequestBody Map<String, String> payload) {
        String statusStr = payload.get("status");
        UserStatus status = UserStatus.valueOf(statusStr.toUpperCase());
        UserResponse response = userService.updateUserStatus(id, status);
        return ApiResponse.success("User status updated", response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Soft delete user", description = "Marks user as deleted and sets status to INACTIVE")
    public ApiResponse<Void> deleteUser(@PathVariable UUID id) {
        userService.deleteUser(id);
        return ApiResponse.success("User deleted successfully", null);
    }
}
