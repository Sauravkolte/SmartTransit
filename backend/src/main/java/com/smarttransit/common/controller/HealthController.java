package com.smarttransit.common.controller;

import com.smarttransit.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/health")
@Tag(name = "Health Check", description = "Endpoints for verifying system status and service connectivity")
public class HealthController {

    private final JdbcTemplate jdbcTemplate;
    private final RedisTemplate<String, Object> redisTemplate;

    public HealthController(JdbcTemplate jdbcTemplate, RedisTemplate<String, Object> redisTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.redisTemplate = redisTemplate;
    }

    @GetMapping
    @Operation(summary = "Get application health status", description = "Checks connectivity to PostgreSQL and Redis")
    public ApiResponse<Map<String, Object>> checkHealth() {
        Map<String, Object> health = new HashMap<>();
        health.put("status", "UP");
        health.put("timestamp", LocalDateTime.now());

        // Check PostgreSQL
        try {
            Integer dbResult = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            health.put("database", dbResult != null && dbResult == 1 ? "CONNECTED" : "UNHEALTHY");
        } catch (Exception e) {
            health.put("database", "DOWN (" + e.getMessage() + ")");
        }

        // Check Redis
        try {
            String pingResult = redisTemplate.getConnectionFactory().getConnection().ping();
            health.put("redis", "PONG".equalsIgnoreCase(pingResult) ? "CONNECTED" : "UNHEALTHY");
        } catch (Exception e) {
            health.put("redis", "DOWN (" + e.getMessage() + ")");
        }

        return ApiResponse.success("SmartTransit API is running", health);
    }
}
