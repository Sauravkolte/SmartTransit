-- ============================================================================
-- SmartTransit Bus Tracking System
-- Migration: V2__create_fleet_tables.sql
-- Description: Creates fleet management tables (buses and drivers)
-- Tables:
--   1. buses   - Fleet vehicles with operational status, specs, and telemetry
--   2. drivers - Driver profiles, licensing, assignments, and emergency details
-- Database: PostgreSQL 16+
-- ============================================================================

-- Ensure uuid-ossp extension is available for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- Table: buses
-- Description: Fleet vehicles with operational status, specs, and live coordinates
-- ============================================================================
CREATE TABLE IF NOT EXISTS buses (
    id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    registration_number         VARCHAR(20) NOT NULL,
    bus_number                  VARCHAR(20) NOT NULL,
    bus_type                    VARCHAR(30) NOT NULL,
    capacity                    INT NOT NULL,
    manufacturer                VARCHAR(100),
    model                       VARCHAR(100),
    manufacturing_year          INT,
    fuel_type                   VARCHAR(20),
    status                      VARCHAR(20) NOT NULL DEFAULT 'INACTIVE',
    current_latitude            DECIMAL(10, 7),
    current_longitude           DECIMAL(10, 7),
    current_speed               DECIMAL(6, 2) DEFAULT 0,
    current_bearing             DECIMAL(5, 2),
    last_location_update        TIMESTAMP,
    insurance_number            VARCHAR(50),
    insurance_expiry            DATE,
    fitness_certificate_expiry  DATE,
    image_url                   VARCHAR(500),
    created_at                  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted                     BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at                  TIMESTAMP,

    CONSTRAINT uq_buses_registration_number UNIQUE (registration_number),
    CONSTRAINT uq_buses_bus_number UNIQUE (bus_number),
    CONSTRAINT chk_buses_bus_type CHECK (bus_type IN ('STANDARD', 'MINI', 'AC', 'DELUXE', 'DOUBLE_DECKER', 'ELECTRIC')),
    CONSTRAINT chk_buses_capacity CHECK (capacity > 0),
    CONSTRAINT chk_buses_manufacturing_year CHECK (manufacturing_year IS NULL OR (manufacturing_year >= 1900 AND manufacturing_year <= 2100)),
    CONSTRAINT chk_buses_fuel_type CHECK (fuel_type IS NULL OR fuel_type IN ('DIESEL', 'CNG', 'ELECTRIC', 'HYBRID', 'PETROL')),
    CONSTRAINT chk_buses_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'MAINTENANCE', 'BREAKDOWN', 'OFFLINE')),
    CONSTRAINT chk_buses_current_latitude CHECK (current_latitude IS NULL OR (current_latitude BETWEEN -90.0 AND 90.0)),
    CONSTRAINT chk_buses_current_longitude CHECK (current_longitude IS NULL OR (current_longitude BETWEEN -180.0 AND 180.0)),
    CONSTRAINT chk_buses_current_speed CHECK (current_speed IS NULL OR current_speed >= 0),
    CONSTRAINT chk_buses_current_bearing CHECK (current_bearing IS NULL OR (current_bearing >= 0 AND current_bearing <= 360))
);

-- ============================================================================
-- Table: drivers
-- Description: Driver profiles, credentials, assigned bus, and contact info
-- ============================================================================
CREATE TABLE IF NOT EXISTS drivers (
    id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                     UUID NOT NULL,
    license_number              VARCHAR(50) NOT NULL,
    license_expiry              DATE NOT NULL,
    address                     TEXT,
    date_of_birth               DATE,
    blood_group                 VARCHAR(5),
    joining_date                DATE NOT NULL,
    experience_years            INT DEFAULT 0,
    status                      VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    assigned_bus_id             UUID,
    emergency_contact_name      VARCHAR(100),
    emergency_contact_phone     VARCHAR(20),
    fcm_token                   VARCHAR(500),
    notes                       TEXT,
    created_at                  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted                     BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at                  TIMESTAMP,

    CONSTRAINT uq_drivers_user_id UNIQUE (user_id),
    CONSTRAINT uq_drivers_license_number UNIQUE (license_number),
    CONSTRAINT fk_drivers_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_drivers_assigned_bus FOREIGN KEY (assigned_bus_id) REFERENCES buses (id) ON DELETE SET NULL,
    CONSTRAINT chk_drivers_experience_years CHECK (experience_years >= 0),
    CONSTRAINT chk_drivers_status CHECK (status IN ('AVAILABLE', 'ON_TRIP', 'OFF_DUTY', 'SUSPENDED')),
    CONSTRAINT chk_drivers_blood_group CHECK (blood_group IS NULL OR blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'))
);

-- ============================================================================
-- Indexes for Fleet Tables
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_buses_deleted ON buses (deleted);
CREATE INDEX IF NOT EXISTS idx_buses_coordinates ON buses (current_latitude, current_longitude);
CREATE INDEX IF NOT EXISTS idx_drivers_deleted ON drivers (deleted);

-- ============================================================================
-- Table and Column Comments
-- ============================================================================

-- Table comments
COMMENT ON TABLE buses IS 'Fleet vehicles operating in transit system with specs, status, and telemetry';
COMMENT ON TABLE drivers IS 'Driver profiles, licensing info, duty status, and vehicle assignments';

-- Column comments: buses
COMMENT ON COLUMN buses.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN buses.registration_number IS 'Unique motor vehicle official registration / license plate number';
COMMENT ON COLUMN buses.bus_number IS 'Unique agency fleet number or callsign (e.g., BUS-101)';
COMMENT ON COLUMN buses.bus_type IS 'Bus classification: STANDARD, MINI, AC, DELUXE, DOUBLE_DECKER, ELECTRIC';
COMMENT ON COLUMN buses.capacity IS 'Maximum passenger seating/standing capacity';
COMMENT ON COLUMN buses.manufacturer IS 'Vehicle manufacturer or brand (e.g., Volvo, Tata)';
COMMENT ON COLUMN buses.model IS 'Vehicle model designation';
COMMENT ON COLUMN buses.manufacturing_year IS 'Year of manufacture';
COMMENT ON COLUMN buses.fuel_type IS 'Propulsion/fuel type: DIESEL, CNG, ELECTRIC, HYBRID, PETROL';
COMMENT ON COLUMN buses.status IS 'Operational status: ACTIVE, INACTIVE, MAINTENANCE, BREAKDOWN, OFFLINE';
COMMENT ON COLUMN buses.current_latitude IS 'Current or last reported GPS latitude (-90 to 90)';
COMMENT ON COLUMN buses.current_longitude IS 'Current or last reported GPS longitude (-180 to 180)';
COMMENT ON COLUMN buses.current_speed IS 'Current vehicle speed in km/h';
COMMENT ON COLUMN buses.current_bearing IS 'Current travel direction heading in degrees (0 to 360)';
COMMENT ON COLUMN buses.last_location_update IS 'Timestamp when the last GPS telemetry update was received';
COMMENT ON COLUMN buses.insurance_number IS 'Commercial policy or certificate number';
COMMENT ON COLUMN buses.insurance_expiry IS 'Expiry date for commercial vehicle insurance';
COMMENT ON COLUMN buses.fitness_certificate_expiry IS 'Expiry date for statutory vehicle roadworthiness certificate';
COMMENT ON COLUMN buses.image_url IS 'URL to bus exterior/interior photo';
COMMENT ON COLUMN buses.created_at IS 'Record creation timestamp';
COMMENT ON COLUMN buses.updated_at IS 'Record last modification timestamp';
COMMENT ON COLUMN buses.deleted IS 'Soft-delete flag';
COMMENT ON COLUMN buses.deleted_at IS 'Timestamp when vehicle record was soft deleted';

-- Column comments: drivers
COMMENT ON COLUMN drivers.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN drivers.user_id IS 'Unique foreign key referencing users(id)';
COMMENT ON COLUMN drivers.license_number IS 'Commercial driver license number, unique across system';
COMMENT ON COLUMN drivers.license_expiry IS 'Expiration date of the commercial driving license';
COMMENT ON COLUMN drivers.address IS 'Physical residential address of the driver';
COMMENT ON COLUMN drivers.date_of_birth IS 'Date of birth for age and verification purposes';
COMMENT ON COLUMN drivers.blood_group IS 'Driver blood group (e.g., O+, A+) for emergency medical response';
COMMENT ON COLUMN drivers.joining_date IS 'Date when the driver was onboarded into the transit system';
COMMENT ON COLUMN drivers.experience_years IS 'Total years of commercial driving experience';
COMMENT ON COLUMN drivers.status IS 'Driver duty state: AVAILABLE, ON_TRIP, OFF_DUTY, SUSPENDED';
COMMENT ON COLUMN drivers.assigned_bus_id IS 'Foreign key referencing currently assigned vehicle in buses(id)';
COMMENT ON COLUMN drivers.emergency_contact_name IS 'Full name of designated emergency contact';
COMMENT ON COLUMN drivers.emergency_contact_phone IS 'Telephone number of designated emergency contact';
COMMENT ON COLUMN drivers.fcm_token IS 'Firebase Cloud Messaging device token for push notifications';
COMMENT ON COLUMN drivers.notes IS 'Internal administrative or operational notes regarding driver';
COMMENT ON COLUMN drivers.created_at IS 'Record creation timestamp';
COMMENT ON COLUMN drivers.updated_at IS 'Record last modification timestamp';
COMMENT ON COLUMN drivers.deleted IS 'Soft-delete flag';
COMMENT ON COLUMN drivers.deleted_at IS 'Timestamp when driver record was soft deleted';

-- ============================================================================
-- Triggers for automatic updated_at timestamp
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_buses_updated_at ON buses;
CREATE TRIGGER trg_buses_updated_at
    BEFORE UPDATE ON buses
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_drivers_updated_at ON drivers;
CREATE TRIGGER trg_drivers_updated_at
    BEFORE UPDATE ON drivers
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();
