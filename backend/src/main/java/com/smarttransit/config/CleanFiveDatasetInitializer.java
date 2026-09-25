package com.smarttransit.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ensures the SmartTransit database contains a clean, curated set of 5 Bus Stops,
 * 5 Unique Routes, 5 Buses, and 5 Drivers (including Harsul T-Point),
 * removing duplicate test records and resetting stationary bus speeds to 0 km/h.
 */
@Component
@Order(100)
public class CleanFiveDatasetInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(CleanFiveDatasetInitializer.class);

    private final JdbcTemplate jdbcTemplate;

    public CleanFiveDatasetInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }


    @Override
    @Transactional
    public void run(String... args) {
        try {
            log.info("Synchronizing clean 5-item dataset (Stops, Routes, Buses, Drivers) including Harsul T-Point...");

            // 1. Clear stale active trip / location history so stationary buses do not show fake movement
            jdbcTemplate.execute("DELETE FROM bus_locations");
            jdbcTemplate.execute("DELETE FROM gps_logs");
            jdbcTemplate.execute("UPDATE trips SET status = 'COMPLETED' WHERE status = 'IN_PROGRESS'");

            // 2. Keep only 5 canonical stops (with Harsul T-Point as #1)
            jdbcTemplate.execute("""
                UPDATE stops SET deleted = true, is_active = false, stop_code = 'DEL-' || RIGHT(id::text, 12)
                WHERE id NOT IN (
                    'a1000000-0000-0000-0000-000000000001'::uuid,
                    'a1000000-0000-0000-0000-000000000002'::uuid,
                    'a1000000-0000-0000-0000-000000000003'::uuid,
                    'a1000000-0000-0000-0000-000000000004'::uuid,
                    'a1000000-0000-0000-0000-000000000005'::uuid
                )
            """);

            jdbcTemplate.execute("""
                INSERT INTO stops (id, name, stop_code, latitude, longitude, address, landmark, has_shelter, is_accessible, is_active, deleted, created_at, updated_at)
                VALUES
                ('a1000000-0000-0000-0000-000000000001'::uuid, 'Harsul T-Point', 'STOP-001', 19.9126000, 75.3438000, 'Jalgaon Road, Harsul, Chhatrapati Sambhajinagar', 'Near Harsul T-Point Junction', true, true, true, false, NOW(), NOW()),
                ('a1000000-0000-0000-0000-000000000002'::uuid, 'Kranti Chowk', 'STOP-002', 19.8762000, 75.3433000, 'Jalna Road, Kranti Chowk, Chhatrapati Sambhajinagar', 'Near Chhatrapati Shivaji Maharaj Statue', true, true, true, false, NOW(), NOW()),
                ('a1000000-0000-0000-0000-000000000003'::uuid, 'CIDCO Bus Stand', 'STOP-003', 19.8739000, 75.3663000, 'N-5, CIDCO, Chhatrapati Sambhajinagar', 'Opposite CIDCO Central Hospital', true, true, true, false, NOW(), NOW()),
                ('a1000000-0000-0000-0000-000000000004'::uuid, 'Central Bus Stand (CBS)', 'STOP-004', 19.8825000, 75.3285000, 'Station Road, CBS, Chhatrapati Sambhajinagar', 'Main MSRTC Bus Terminal', true, true, true, false, NOW(), NOW()),
                ('a1000000-0000-0000-0000-000000000005'::uuid, 'Aurangabad Railway Station', 'STOP-005', 19.8605000, 75.3202000, 'Station Road, Padampura, Chhatrapati Sambhajinagar', 'Main Railway Station Entrance', true, true, true, false, NOW(), NOW())
                ON CONFLICT (id) DO UPDATE SET
                    name = EXCLUDED.name,
                    stop_code = EXCLUDED.stop_code,
                    latitude = EXCLUDED.latitude,
                    longitude = EXCLUDED.longitude,
                    address = EXCLUDED.address,
                    landmark = EXCLUDED.landmark,
                    is_active = true,
                    deleted = false,
                    updated_at = NOW()
            """);

            // 3. Keep only 5 unique routes (with Harsul T-Point routes)
            jdbcTemplate.execute("""
                UPDATE routes SET deleted = true, is_active = false, route_number = 'DEL-' || RIGHT(id::text, 12)
                WHERE id NOT IN (
                    'b1000000-0000-0000-0000-000000000001'::uuid,
                    'b1000000-0000-0000-0000-000000000002'::uuid,
                    'b1000000-0000-0000-0000-000000000003'::uuid,
                    'b1000000-0000-0000-0000-000000000004'::uuid,
                    'b1000000-0000-0000-0000-000000000005'::uuid
                )
            """);

            jdbcTemplate.execute("""
                INSERT INTO routes (id, route_number, name, description, start_point, end_point, total_distance_km, estimated_duration_min, frequency_min, is_circular, is_active, deleted, color, created_at, updated_at)
                VALUES
                ('b1000000-0000-0000-0000-000000000001'::uuid, '101', 'Harsul T-Point to Railway Station', 'Direct city corridor from Harsul T-Point via Central Bus Stand and Kranti Chowk to Railway Station', 'Harsul T-Point', 'Aurangabad Railway Station', 8.5, 28, 15, false, true, false, '#2563EB', NOW(), NOW()),
                ('b1000000-0000-0000-0000-000000000002'::uuid, '102', 'Harsul T-Point to CIDCO Bus Stand', 'North-to-East express connector linking Harsul T-Point, CBS, and CIDCO N-5 Terminal', 'Harsul T-Point', 'CIDCO Bus Stand', 7.6, 24, 15, false, true, false, '#059669', NOW(), NOW()),
                ('b1000000-0000-0000-0000-000000000003'::uuid, '103', 'CBS to CIDCO Express', 'High-frequency spine connecting Central Bus Stand, Kranti Chowk, and CIDCO Bus Stand', 'Central Bus Stand (CBS)', 'CIDCO Bus Stand', 6.2, 20, 12, false, true, false, '#7C3AED', NOW(), NOW()),
                ('b1000000-0000-0000-0000-000000000004'::uuid, '104', 'Kranti Chowk to Railway Station Shuttle', 'Central commuter link between Kranti Chowk and Aurangabad Railway Station', 'Kranti Chowk', 'Aurangabad Railway Station', 4.1, 14, 10, false, true, false, '#EA580C', NOW(), NOW()),
                ('b1000000-0000-0000-0000-000000000005'::uuid, '105', 'CIDCO to Railway Station Direct', 'East-to-West transit line from CIDCO Bus Stand via Kranti Chowk to Railway Station', 'CIDCO Bus Stand', 'Aurangabad Railway Station', 7.8, 25, 15, false, true, false, '#DC2626', NOW(), NOW())
                ON CONFLICT (id) DO UPDATE SET
                    route_number = EXCLUDED.route_number,
                    name = EXCLUDED.name,
                    description = EXCLUDED.description,
                    start_point = EXCLUDED.start_point,
                    end_point = EXCLUDED.end_point,
                    total_distance_km = EXCLUDED.total_distance_km,
                    estimated_duration_min = EXCLUDED.estimated_duration_min,
                    frequency_min = EXCLUDED.frequency_min,
                    is_active = true,
                    deleted = false,
                    color = EXCLUDED.color,
                    updated_at = NOW()
            """);

            // 4. Rebuild route_stops cleanly for the 5 routes
            jdbcTemplate.execute("DELETE FROM route_stops");
            jdbcTemplate.execute("""
                INSERT INTO route_stops (id, route_id, stop_id, sequence_number, distance_from_start_km, estimated_time_from_start_min, created_at) VALUES
                ('d1000000-0000-0000-0000-000000000001'::uuid, 'b1000000-0000-0000-0000-000000000001'::uuid, 'a1000000-0000-0000-0000-000000000001'::uuid, 1, 0.0, 0, NOW()),
                ('d1000000-0000-0000-0000-000000000002'::uuid, 'b1000000-0000-0000-0000-000000000001'::uuid, 'a1000000-0000-0000-0000-000000000004'::uuid, 2, 3.8, 12, NOW()),
                ('d1000000-0000-0000-0000-000000000003'::uuid, 'b1000000-0000-0000-0000-000000000001'::uuid, 'a1000000-0000-0000-0000-000000000002'::uuid, 3, 6.2, 20, NOW()),
                ('d1000000-0000-0000-0000-000000000004'::uuid, 'b1000000-0000-0000-0000-000000000001'::uuid, 'a1000000-0000-0000-0000-000000000005'::uuid, 4, 8.5, 28, NOW()),
                ('d1000000-0000-0000-0000-000000000005'::uuid, 'b1000000-0000-0000-0000-000000000002'::uuid, 'a1000000-0000-0000-0000-000000000001'::uuid, 1, 0.0, 0, NOW()),
                ('d1000000-0000-0000-0000-000000000006'::uuid, 'b1000000-0000-0000-0000-000000000002'::uuid, 'a1000000-0000-0000-0000-000000000004'::uuid, 2, 3.8, 12, NOW()),
                ('d1000000-0000-0000-0000-000000000007'::uuid, 'b1000000-0000-0000-0000-000000000002'::uuid, 'a1000000-0000-0000-0000-000000000003'::uuid, 3, 7.6, 24, NOW()),
                ('d1000000-0000-0000-0000-000000000008'::uuid, 'b1000000-0000-0000-0000-000000000003'::uuid, 'a1000000-0000-0000-0000-000000000004'::uuid, 1, 0.0, 0, NOW()),
                ('d1000000-0000-0000-0000-000000000009'::uuid, 'b1000000-0000-0000-0000-000000000003'::uuid, 'a1000000-0000-0000-0000-000000000002'::uuid, 2, 2.4, 8, NOW()),
                ('d1000000-0000-0000-0000-000000000010'::uuid, 'b1000000-0000-0000-0000-000000000003'::uuid, 'a1000000-0000-0000-0000-000000000003'::uuid, 3, 6.2, 20, NOW()),
                ('d1000000-0000-0000-0000-000000000011'::uuid, 'b1000000-0000-0000-0000-000000000004'::uuid, 'a1000000-0000-0000-0000-000000000002'::uuid, 1, 0.0, 0, NOW()),
                ('d1000000-0000-0000-0000-000000000012'::uuid, 'b1000000-0000-0000-0000-000000000004'::uuid, 'a1000000-0000-0000-0000-000000000005'::uuid, 2, 4.1, 14, NOW()),
                ('d1000000-0000-0000-0000-000000000013'::uuid, 'b1000000-0000-0000-0000-000000000005'::uuid, 'a1000000-0000-0000-0000-000000000003'::uuid, 1, 0.0, 0, NOW()),
                ('d1000000-0000-0000-0000-000000000014'::uuid, 'b1000000-0000-0000-0000-000000000005'::uuid, 'a1000000-0000-0000-0000-000000000002'::uuid, 2, 4.5, 14, NOW()),
                ('d1000000-0000-0000-0000-000000000015'::uuid, 'b1000000-0000-0000-0000-000000000005'::uuid, 'a1000000-0000-0000-0000-000000000005'::uuid, 3, 7.8, 24, NOW())
            """);

            // 5. Keep only 5 canonical buses (with Bus #1 stationed at Harsul T-Point and speed = 0.0)
            jdbcTemplate.execute("""
                UPDATE buses SET deleted = true, status = 'INACTIVE', bus_number = 'D-' || RIGHT(id::text, 12), registration_number = 'R-' || RIGHT(id::text, 12)
                WHERE id NOT IN (
                    'c1000000-0000-0000-0000-000000000001'::uuid,
                    'c1000000-0000-0000-0000-000000000002'::uuid,
                    'c1000000-0000-0000-0000-000000000003'::uuid,
                    'c1000000-0000-0000-0000-000000000004'::uuid,
                    'c1000000-0000-0000-0000-000000000005'::uuid
                )
            """);

            jdbcTemplate.execute("""
                INSERT INTO buses (id, bus_number, registration_number, bus_type, capacity, status, deleted, current_latitude, current_longitude, current_speed, current_bearing, last_location_update, created_at, updated_at)
                VALUES
                ('c1000000-0000-0000-0000-000000000001'::uuid, 'CSB-101 Harsul', 'MH-20-BL-1101', 'ELECTRIC', 52, 'ACTIVE', false, 19.9126, 75.3438, 0.0, 180.0, NOW(), NOW(), NOW()),
                ('c1000000-0000-0000-0000-000000000002'::uuid, 'CSB-102 Harsul Exp', 'MH-20-BL-1102', 'DELUXE', 45, 'ACTIVE', false, 19.8902, 75.3342, 0.0, 145.0, NOW(), NOW(), NOW()),
                ('c1000000-0000-0000-0000-000000000003'::uuid, 'CSB-103 CBS-CIDCO', 'MH-20-BL-1103', 'ELECTRIC', 52, 'ACTIVE', false, 19.8825, 75.3285, 0.0, 120.0, NOW(), NOW(), NOW()),
                ('c1000000-0000-0000-0000-000000000004'::uuid, 'CSB-104 Kranti Chk', 'MH-20-BL-1104', 'STANDARD', 48, 'ACTIVE', false, 19.8762, 75.3433, 0.0, 210.0, NOW(), NOW(), NOW()),
                ('c1000000-0000-0000-0000-000000000005'::uuid, 'CSB-105 CIDCO Std', 'MH-20-BL-1105', 'MINI', 32, 'ACTIVE', false, 19.8739, 75.3663, 0.0, 270.0, NOW(), NOW(), NOW())
                ON CONFLICT (id) DO UPDATE SET
                    bus_number = EXCLUDED.bus_number,
                    registration_number = EXCLUDED.registration_number,
                    bus_type = EXCLUDED.bus_type,
                    capacity = EXCLUDED.capacity,
                    status = 'ACTIVE',
                    deleted = false,
                    current_latitude = EXCLUDED.current_latitude,
                    current_longitude = EXCLUDED.current_longitude,
                    current_speed = 0.0,
                    current_bearing = EXCLUDED.current_bearing,
                    last_location_update = NOW(),
                    updated_at = NOW()
            """);

            // 6. Keep only 5 drivers and set them to AVAILABLE
            jdbcTemplate.execute("""
                UPDATE drivers SET deleted = true, status = 'OFF_DUTY', license_number = 'DL-' || RIGHT(id::text, 12)
                WHERE id NOT IN (
                    SELECT id FROM drivers WHERE deleted = false ORDER BY created_at ASC LIMIT 5
                )
            """);
            jdbcTemplate.execute("UPDATE drivers SET status = 'AVAILABLE' WHERE deleted = false");

            log.info("Successfully synchronized 5 Stops, 5 Routes, 5 Buses (stationary 0 km/h), and 5 Drivers with Harsul T-Point.");
        } catch (Exception e) {
            log.warn("CleanFiveDatasetInitializer encountered non-fatal SQL error: {}", e.getMessage());
        }
    }
}
