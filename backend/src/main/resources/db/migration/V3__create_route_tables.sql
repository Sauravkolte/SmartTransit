-- ============================================================================
-- SmartTransit Bus Tracking System
-- Migration: V3__create_route_tables.sql
-- Description: Creates route and stop tables (routes, stops, route_stops)
-- Database: PostgreSQL 16+
-- ============================================================================

-- Ensure uuid-ossp extension is available for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- Table: routes
-- Description: Transit routes with source and destination details
-- ============================================================================
CREATE TABLE IF NOT EXISTS routes (
    id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_number                VARCHAR(20) NOT NULL,
    route_name                  VARCHAR(200) NOT NULL,
    source                      VARCHAR(200) NOT NULL,
    destination                 VARCHAR(200) NOT NULL,
    description                 TEXT,
    distance_km                 DECIMAL(8, 2),
    estimated_duration_minutes  INT,
    status                      VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    color_code                  VARCHAR(7) DEFAULT '#4F46E5',
    created_at                  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted                     BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at                  TIMESTAMP,

    CONSTRAINT uq_routes_route_number UNIQUE (route_number),
    CONSTRAINT chk_routes_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    CONSTRAINT chk_routes_distance CHECK (distance_km IS NULL OR distance_km >= 0),
    CONSTRAINT chk_routes_duration CHECK (estimated_duration_minutes IS NULL OR estimated_duration_minutes > 0)
);

-- ============================================================================
-- Table: stops
-- Description: Geographic bus stops along transit routes
-- ============================================================================
CREATE TABLE IF NOT EXISTS stops (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stop_name       VARCHAR(200) NOT NULL,
    stop_code       VARCHAR(20),
    latitude        DECIMAL(10, 7) NOT NULL,
    longitude       DECIMAL(10, 7) NOT NULL,
    address         TEXT,
    landmark        VARCHAR(200),
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted         BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at      TIMESTAMP,

    CONSTRAINT uq_stops_stop_code UNIQUE (stop_code),
    CONSTRAINT chk_stops_latitude CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_stops_longitude CHECK (longitude BETWEEN -180 AND 180),
    CONSTRAINT chk_stops_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'TEMPORARY_CLOSED'))
);

-- ============================================================================
-- Table: route_stops
-- Description: Join table mapping stops to routes with sequence order
-- ============================================================================
CREATE TABLE IF NOT EXISTS route_stops (
    id                              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_id                        UUID NOT NULL,
    stop_id                         UUID NOT NULL,
    sequence_number                 INT NOT NULL,
    distance_from_start_km          DECIMAL(8, 2),
    estimated_time_from_start_min   INT,
    created_at                      TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_route_stops_route FOREIGN KEY (route_id) REFERENCES routes (id) ON DELETE CASCADE,
    CONSTRAINT fk_route_stops_stop FOREIGN KEY (stop_id) REFERENCES stops (id) ON DELETE CASCADE,
    CONSTRAINT uq_route_stops_route_stop UNIQUE (route_id, stop_id),
    CONSTRAINT uq_route_stops_route_sequence UNIQUE (route_id, sequence_number),
    CONSTRAINT chk_route_stops_sequence_number CHECK (sequence_number > 0),
    CONSTRAINT chk_route_stops_distance CHECK (distance_from_start_km IS NULL OR distance_from_start_km >= 0),
    CONSTRAINT chk_route_stops_time CHECK (estimated_time_from_start_min IS NULL OR estimated_time_from_start_min >= 0)
);

-- ============================================================================
-- Indexes for Performance
-- ============================================================================

-- routes indexes
CREATE INDEX IF NOT EXISTS idx_routes_status ON routes (status);
CREATE INDEX IF NOT EXISTS idx_routes_deleted ON routes (deleted);

-- stops indexes
CREATE INDEX IF NOT EXISTS idx_stops_status ON stops (status);
CREATE INDEX IF NOT EXISTS idx_stops_deleted ON stops (deleted);
CREATE INDEX IF NOT EXISTS idx_stops_coordinates ON stops (latitude, longitude);

-- route_stops indexes (foreign key and query optimization)
CREATE INDEX IF NOT EXISTS idx_route_stops_route_id ON route_stops (route_id);
CREATE INDEX IF NOT EXISTS idx_route_stops_stop_id ON route_stops (stop_id);

-- ============================================================================
-- Table and Column Comments
-- ============================================================================

-- Table comments
COMMENT ON TABLE routes IS 'Transit bus routes containing path endpoints, configuration, and operational status';
COMMENT ON TABLE stops IS 'Geographic bus stop locations with coordinates and address info';
COMMENT ON TABLE route_stops IS 'Ordered sequence of stops defining each transit route itinerary';

-- Column comments: routes
COMMENT ON COLUMN routes.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN routes.route_number IS 'Unique human-readable route identifier (e.g. 101, 23A)';
COMMENT ON COLUMN routes.route_name IS 'Full descriptive name of the route';
COMMENT ON COLUMN routes.source IS 'Starting terminal or location of the route';
COMMENT ON COLUMN routes.destination IS 'Ending terminal or destination of the route';
COMMENT ON COLUMN routes.description IS 'Detailed information about route operations or path';
COMMENT ON COLUMN routes.distance_km IS 'Total length of route in kilometers';
COMMENT ON COLUMN routes.estimated_duration_minutes IS 'Estimated one-way journey duration in minutes';
COMMENT ON COLUMN routes.status IS 'Operational status: ACTIVE, INACTIVE, or SUSPENDED';
COMMENT ON COLUMN routes.color_code IS 'HEX color code used for UI and map display';
COMMENT ON COLUMN routes.created_at IS 'Timestamp of record creation';
COMMENT ON COLUMN routes.updated_at IS 'Timestamp of last record update';
COMMENT ON COLUMN routes.deleted IS 'Soft deletion flag';
COMMENT ON COLUMN routes.deleted_at IS 'Timestamp of soft deletion';

-- Column comments: stops
COMMENT ON COLUMN stops.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN stops.stop_name IS 'Descriptive name of the bus stop';
COMMENT ON COLUMN stops.stop_code IS 'Unique alphanumeric code identifying the stop';
COMMENT ON COLUMN stops.latitude IS 'Latitude coordinate in decimal degrees (-90 to 90)';
COMMENT ON COLUMN stops.longitude IS 'Longitude coordinate in decimal degrees (-180 to 180)';
COMMENT ON COLUMN stops.address IS 'Physical address or street description of the stop';
COMMENT ON COLUMN stops.landmark IS 'Prominent nearby landmark for easy reference';
COMMENT ON COLUMN stops.status IS 'Operational status: ACTIVE, INACTIVE, or TEMPORARY_CLOSED';
COMMENT ON COLUMN stops.created_at IS 'Timestamp of record creation';
COMMENT ON COLUMN stops.updated_at IS 'Timestamp of last record update';
COMMENT ON COLUMN stops.deleted IS 'Soft deletion flag';
COMMENT ON COLUMN stops.deleted_at IS 'Timestamp of soft deletion';

-- Column comments: route_stops
COMMENT ON COLUMN route_stops.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN route_stops.route_id IS 'Foreign key referencing routes(id)';
COMMENT ON COLUMN route_stops.stop_id IS 'Foreign key referencing stops(id)';
COMMENT ON COLUMN route_stops.sequence_number IS '1-based sequential position of stop along the route';
COMMENT ON COLUMN route_stops.distance_from_start_km IS 'Cumulative distance in km from route start to this stop';
COMMENT ON COLUMN route_stops.estimated_time_from_start_min IS 'Cumulative estimated travel time in minutes from route start';
COMMENT ON COLUMN route_stops.created_at IS 'Timestamp of record creation';
