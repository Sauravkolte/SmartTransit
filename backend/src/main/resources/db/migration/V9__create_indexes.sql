-- ============================================================
-- SmartTransit - Flyway Migration V9
-- Performance Indexes
-- ============================================================
-- Creates indexes for query optimization across all tables.
-- Indexes are designed for the most common query patterns:
--   - Looking up entities by status
--   - Searching by name/number
--   - Querying GPS data by bus and time range
--   - Finding active trips/assignments
--   - Notification lookups by user
-- ============================================================

-- Ensure text search extension is available
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ========================
-- Users
-- ========================
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_users_status ON users (status) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_users_name_trgm ON users USING gin (name gin_trgm_ops);

-- ========================
-- Buses
-- ========================
CREATE INDEX IF NOT EXISTS idx_buses_status ON buses (status) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_buses_registration ON buses (registration_number) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_buses_bus_number ON buses (bus_number) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_buses_last_location_update ON buses (last_location_update) WHERE status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_buses_name_trgm ON buses USING gin (bus_number gin_trgm_ops);

-- ========================
-- Drivers
-- ========================
CREATE INDEX IF NOT EXISTS idx_drivers_user_id ON drivers (user_id) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers (status) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_drivers_assigned_bus ON drivers (assigned_bus_id) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_drivers_license ON drivers (license_number) WHERE deleted = FALSE;

-- ========================
-- Routes
-- ========================
CREATE INDEX IF NOT EXISTS idx_routes_status ON routes (status) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_routes_route_number ON routes (route_number) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_routes_name_trgm ON routes USING gin (route_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_routes_source_trgm ON routes USING gin (source gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_routes_dest_trgm ON routes USING gin (destination gin_trgm_ops);

-- ========================
-- Stops
-- ========================
CREATE INDEX IF NOT EXISTS idx_stops_status ON stops (status) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_stops_coordinates ON stops (latitude, longitude) WHERE deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_stops_name_trgm ON stops USING gin (stop_name gin_trgm_ops);

-- ========================
-- Route Stops
-- ========================
CREATE INDEX IF NOT EXISTS idx_route_stops_route ON route_stops (route_id, sequence_number);
CREATE INDEX IF NOT EXISTS idx_route_stops_stop ON route_stops (stop_id);

-- ========================
-- Trips
-- ========================
CREATE INDEX IF NOT EXISTS idx_trips_bus_id ON trips (bus_id);
CREATE INDEX IF NOT EXISTS idx_trips_driver_id ON trips (driver_id);
CREATE INDEX IF NOT EXISTS idx_trips_route_id ON trips (route_id);
CREATE INDEX IF NOT EXISTS idx_trips_status ON trips (status);
CREATE INDEX IF NOT EXISTS idx_trips_bus_status ON trips (bus_id, status);
CREATE INDEX IF NOT EXISTS idx_trips_driver_status ON trips (driver_id, status);
CREATE INDEX IF NOT EXISTS idx_trips_scheduled_start ON trips (scheduled_start_time);
CREATE INDEX IF NOT EXISTS idx_trips_actual_start ON trips (actual_start_time);

-- ========================
-- Bus Locations (High-volume - critical indexes)
-- ========================
CREATE INDEX IF NOT EXISTS idx_bus_locations_bus_time ON bus_locations (bus_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_bus_locations_trip ON bus_locations (trip_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_bus_locations_recorded ON bus_locations (recorded_at DESC);

-- ========================
-- GPS Logs (High-volume - critical indexes)
-- ========================
CREATE INDEX IF NOT EXISTS idx_gps_logs_bus_time ON gps_logs (bus_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_gps_logs_driver_time ON gps_logs (driver_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_gps_logs_trip ON gps_logs (trip_id, recorded_at DESC);

-- ========================
-- Driver Assignments
-- ========================
CREATE INDEX IF NOT EXISTS idx_driver_assignments_driver ON driver_assignments (driver_id, status);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_bus ON driver_assignments (bus_id, status);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_route ON driver_assignments (route_id, status);

-- ========================
-- Bus Assignments
-- ========================
CREATE INDEX IF NOT EXISTS idx_bus_assignments_bus ON bus_assignments (bus_id, status);
CREATE INDEX IF NOT EXISTS idx_bus_assignments_route ON bus_assignments (route_id, status);

-- ========================
-- Maintenance Records
-- ========================
CREATE INDEX IF NOT EXISTS idx_maintenance_bus ON maintenance_records (bus_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_records (status);
CREATE INDEX IF NOT EXISTS idx_maintenance_scheduled ON maintenance_records (scheduled_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_next ON maintenance_records (next_maintenance_date);

-- ========================
-- Emergency Alerts
-- ========================
CREATE INDEX IF NOT EXISTS idx_emergency_bus ON emergency_alerts (bus_id);
CREATE INDEX IF NOT EXISTS idx_emergency_driver ON emergency_alerts (driver_id);
CREATE INDEX IF NOT EXISTS idx_emergency_trip ON emergency_alerts (trip_id);
CREATE INDEX IF NOT EXISTS idx_emergency_type ON emergency_alerts (alert_type);
CREATE INDEX IF NOT EXISTS idx_emergency_severity ON emergency_alerts (severity);
CREATE INDEX IF NOT EXISTS idx_emergency_resolved ON emergency_alerts (resolved);
CREATE INDEX IF NOT EXISTS idx_emergency_created ON emergency_alerts (created_at DESC);

-- ========================
-- Notifications
-- ========================
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications (user_id) WHERE is_read = FALSE;

-- ========================
-- Favorites
-- ========================
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites (user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_entity ON favorites (entity_type, entity_id);

-- ========================
-- Feedback
-- ========================
CREATE INDEX IF NOT EXISTS idx_feedback_trip ON feedback (trip_id);
CREATE INDEX IF NOT EXISTS idx_feedback_bus ON feedback (bus_id);
CREATE INDEX IF NOT EXISTS idx_feedback_driver ON feedback (driver_id);
CREATE INDEX IF NOT EXISTS idx_feedback_passenger ON feedback (passenger_id);

-- ========================
-- Audit Logs
-- ========================
CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs (created_at DESC);
