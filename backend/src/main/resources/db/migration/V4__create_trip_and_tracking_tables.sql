-- ============================================================================
-- SmartTransit Bus Tracking System
-- Migration: V4__create_trip_and_tracking_tables.sql
-- Description: Creates trip execution and real-time/historical GPS tracking tables:
--              1. trips          - Transit trip runs, schedules, metrics, and completion stats
--              2. bus_locations  - Curated high-volume historical vehicle GPS locations
--              3. gps_logs       - Raw GPS telemetry data received from driver mobile app
-- Database: PostgreSQL 16+
-- ============================================================================

-- Ensure uuid-ossp extension is available for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. Table: trips
-- Description: Scheduled and active transit journeys linking bus, driver, and route
-- ============================================================================
CREATE TABLE IF NOT EXISTS trips (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bus_id                  UUID NOT NULL,
    driver_id               UUID NOT NULL,
    route_id                UUID NOT NULL,
    status                  VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    scheduled_start_time    TIMESTAMP,
    actual_start_time       TIMESTAMP,
    actual_end_time         TIMESTAMP,
    start_latitude          DECIMAL(10, 7),
    start_longitude         DECIMAL(10, 7),
    end_latitude            DECIMAL(10, 7),
    end_longitude           DECIMAL(10, 7),
    distance_travelled_km   DECIMAL(8, 2) DEFAULT 0,
    duration_minutes        INT,
    passenger_count         INT DEFAULT 0,
    delay_minutes           INT DEFAULT 0,
    notes                   TEXT,
    created_at              TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_trips_bus FOREIGN KEY (bus_id) REFERENCES buses (id) ON DELETE CASCADE,
    CONSTRAINT fk_trips_driver FOREIGN KEY (driver_id) REFERENCES drivers (id) ON DELETE CASCADE,
    CONSTRAINT fk_trips_route FOREIGN KEY (route_id) REFERENCES routes (id) ON DELETE CASCADE,
    CONSTRAINT chk_trips_status CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'PAUSED', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT chk_trips_start_latitude CHECK (start_latitude IS NULL OR (start_latitude BETWEEN -90.0 AND 90.0)),
    CONSTRAINT chk_trips_start_longitude CHECK (start_longitude IS NULL OR (start_longitude BETWEEN -180.0 AND 180.0)),
    CONSTRAINT chk_trips_end_latitude CHECK (end_latitude IS NULL OR (end_latitude BETWEEN -90.0 AND 90.0)),
    CONSTRAINT chk_trips_end_longitude CHECK (end_longitude IS NULL OR (end_longitude BETWEEN -180.0 AND 180.0)),
    CONSTRAINT chk_trips_distance CHECK (distance_travelled_km IS NULL OR distance_travelled_km >= 0),
    CONSTRAINT chk_trips_duration CHECK (duration_minutes IS NULL OR duration_minutes >= 0),
    CONSTRAINT chk_trips_passenger_count CHECK (passenger_count IS NULL OR passenger_count >= 0)
);

-- ============================================================================
-- 2. Table: bus_locations
-- Description: Curated time-series vehicle location tracking records.
--
-- ARCHITECTURAL NOTE: Foreign keys to buses(id) and trips(id) are intentionally
-- omitted for performance optimization on this high-volume table. Ingesting
-- real-time GPS telemetry from hundreds of fleet vehicles every 3-5 seconds
-- generates millions of rows. Omitting foreign key constraints removes foreign key
-- check overhead, locks, and indexing overhead on parent tables during high-frequency
-- concurrent inserts. Referential integrity is managed at the application service layer.
-- Dedicated indexes on bus_id and trip_id support fast query lookups.
-- ============================================================================
CREATE TABLE IF NOT EXISTS bus_locations (
    id          BIGSERIAL PRIMARY KEY,
    bus_id      UUID NOT NULL,
    trip_id     UUID,
    latitude    DECIMAL(10, 7) NOT NULL,
    longitude   DECIMAL(10, 7) NOT NULL,
    speed       DECIMAL(6, 2) DEFAULT 0,
    bearing     DECIMAL(5, 2),
    accuracy    DECIMAL(6, 2),
    recorded_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_bus_locations_latitude CHECK (latitude BETWEEN -90.0 AND 90.0),
    CONSTRAINT chk_bus_locations_longitude CHECK (longitude BETWEEN -180.0 AND 180.0),
    CONSTRAINT chk_bus_locations_speed CHECK (speed IS NULL OR speed >= 0),
    CONSTRAINT chk_bus_locations_bearing CHECK (bearing IS NULL OR (bearing >= 0 AND bearing <= 360.0)),
    CONSTRAINT chk_bus_locations_accuracy CHECK (accuracy IS NULL OR accuracy >= 0)
);

-- Indexes for bus_locations table
-- Note: An index on bus_id is added here per high-volume performance requirements.
CREATE INDEX IF NOT EXISTS idx_bus_locations_bus_id ON bus_locations (bus_id);
CREATE INDEX IF NOT EXISTS idx_bus_locations_trip_id ON bus_locations (trip_id);

-- ============================================================================
-- 3. Table: gps_logs
-- Description: Raw GPS data packets ingested directly from the driver mobile app.
--
-- ARCHITECTURAL NOTE: Foreign keys are omitted on this append-only audit/staging
-- table to guarantee maximum write throughput and fault tolerance during network
-- bursts or batch synchronization from mobile clients operating in offline mode.
-- ============================================================================
CREATE TABLE IF NOT EXISTS gps_logs (
    id          BIGSERIAL PRIMARY KEY,
    bus_id      UUID NOT NULL,
    driver_id   UUID NOT NULL,
    trip_id     UUID,
    latitude    DECIMAL(10, 7) NOT NULL,
    longitude   DECIMAL(10, 7) NOT NULL,
    speed       DECIMAL(6, 2) DEFAULT 0,
    bearing     DECIMAL(5, 2),
    accuracy    DECIMAL(6, 2),
    altitude    DECIMAL(10, 2),
    recorded_at TIMESTAMP NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_gps_logs_latitude CHECK (latitude BETWEEN -90.0 AND 90.0),
    CONSTRAINT chk_gps_logs_longitude CHECK (longitude BETWEEN -180.0 AND 180.0),
    CONSTRAINT chk_gps_logs_speed CHECK (speed IS NULL OR speed >= 0),
    CONSTRAINT chk_gps_logs_bearing CHECK (bearing IS NULL OR (bearing >= 0 AND bearing <= 360.0)),
    CONSTRAINT chk_gps_logs_accuracy CHECK (accuracy IS NULL OR accuracy >= 0)
);

-- Indexes for gps_logs table
CREATE INDEX IF NOT EXISTS idx_gps_logs_bus_id ON gps_logs (bus_id);
CREATE INDEX IF NOT EXISTS idx_gps_logs_driver_id ON gps_logs (driver_id);
CREATE INDEX IF NOT EXISTS idx_gps_logs_trip_id ON gps_logs (trip_id);

-- ============================================================================
-- 4. Trigger for updated_at Automation
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_trips_updated_at ON trips;
CREATE TRIGGER trg_trips_updated_at
    BEFORE UPDATE ON trips
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();

-- ============================================================================
-- 5. Table Comments
-- ============================================================================
COMMENT ON TABLE trips IS 'Transit trip schedules, in-progress execution, and historical operational metrics';
COMMENT ON TABLE bus_locations IS 'Historical GPS vehicle location telemetry. Foreign key constraints are omitted intentionally for high-volume ingest performance.';
COMMENT ON TABLE gps_logs IS 'Raw, append-only GPS telemetry logs received directly from driver mobile devices';

-- ============================================================================
-- 6. Column Comments: trips
-- ============================================================================
COMMENT ON COLUMN trips.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN trips.bus_id IS 'Assigned transit vehicle referencing buses(id)';
COMMENT ON COLUMN trips.driver_id IS 'Assigned vehicle operator referencing drivers(id)';
COMMENT ON COLUMN trips.route_id IS 'Assigned transit line route referencing routes(id)';
COMMENT ON COLUMN trips.status IS 'Trip lifecycle state: SCHEDULED, IN_PROGRESS, PAUSED, COMPLETED, CANCELLED';
COMMENT ON COLUMN trips.scheduled_start_time IS 'Timetable planned departure timestamp';
COMMENT ON COLUMN trips.actual_start_time IS 'Timestamp when the driver started the trip';
COMMENT ON COLUMN trips.actual_end_time IS 'Timestamp when the trip was marked completed or cancelled';
COMMENT ON COLUMN trips.start_latitude IS 'GPS latitude coordinate where trip was started (-90 to 90)';
COMMENT ON COLUMN trips.start_longitude IS 'GPS longitude coordinate where trip was started (-180 to 180)';
COMMENT ON COLUMN trips.end_latitude IS 'GPS latitude coordinate where trip was completed (-90 to 90)';
COMMENT ON COLUMN trips.end_longitude IS 'GPS longitude coordinate where trip was completed (-180 to 180)';
COMMENT ON COLUMN trips.distance_travelled_km IS 'Total odometer distance accumulated during the trip in kilometers';
COMMENT ON COLUMN trips.duration_minutes IS 'Total trip elapsed travel time in minutes';
COMMENT ON COLUMN trips.passenger_count IS 'Aggregate count of passengers carried or boarded during trip';
COMMENT ON COLUMN trips.delay_minutes IS 'Schedule adherence deviation in minutes (positive for late, negative for early)';
COMMENT ON COLUMN trips.notes IS 'Operator, dispatcher, or supervisor operational notes';
COMMENT ON COLUMN trips.created_at IS 'Record creation timestamp';
COMMENT ON COLUMN trips.updated_at IS 'Record last modification timestamp';

-- ============================================================================
-- 7. Column Comments: bus_locations
-- ============================================================================
COMMENT ON COLUMN bus_locations.id IS 'Autoincrementing 64-bit integer primary key';
COMMENT ON COLUMN bus_locations.bus_id IS 'Identifier of the reporting bus (no FK constraint for insert performance on high-volume table)';
COMMENT ON COLUMN bus_locations.trip_id IS 'Identifier of active trip during location report, if applicable (no FK constraint)';
COMMENT ON COLUMN bus_locations.latitude IS 'Reported latitude in decimal degrees (-90 to 90)';
COMMENT ON COLUMN bus_locations.longitude IS 'Reported longitude in decimal degrees (-180 to 180)';
COMMENT ON COLUMN bus_locations.speed IS 'Vehicle speed at time of report in km/h';
COMMENT ON COLUMN bus_locations.bearing IS 'Heading compass angle in degrees (0 to 360)';
COMMENT ON COLUMN bus_locations.accuracy IS 'Horizontal GPS accuracy radius in meters';
COMMENT ON COLUMN bus_locations.recorded_at IS 'Device GPS capture timestamp';

-- ============================================================================
-- 8. Column Comments: gps_logs
-- ============================================================================
COMMENT ON COLUMN gps_logs.id IS 'Autoincrementing 64-bit integer primary key';
COMMENT ON COLUMN gps_logs.bus_id IS 'Vehicle identifier associated with GPS packet (no FK for write performance)';
COMMENT ON COLUMN gps_logs.driver_id IS 'Driver user/operator identifier transmitting GPS packet (no FK for write performance)';
COMMENT ON COLUMN gps_logs.trip_id IS 'Associated trip identifier, if trip is in progress (no FK for write performance)';
COMMENT ON COLUMN gps_logs.latitude IS 'Raw latitude coordinate in decimal degrees (-90 to 90)';
COMMENT ON COLUMN gps_logs.longitude IS 'Raw longitude coordinate in decimal degrees (-180 to 180)';
COMMENT ON COLUMN gps_logs.speed IS 'Raw instantaneous speed in km/h';
COMMENT ON COLUMN gps_logs.bearing IS 'Raw compass heading bearing in degrees (0 to 360)';
COMMENT ON COLUMN gps_logs.accuracy IS 'Reported horizontal location accuracy radius in meters';
COMMENT ON COLUMN gps_logs.altitude IS 'Altitude above sea level in meters';
COMMENT ON COLUMN gps_logs.recorded_at IS 'Timestamp recorded by mobile device GPS sensor';
COMMENT ON COLUMN gps_logs.created_at IS 'Server ingest timestamp when log record was persisted';
