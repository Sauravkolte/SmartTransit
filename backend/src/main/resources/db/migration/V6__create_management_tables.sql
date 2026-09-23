-- ============================================================================
-- SmartTransit Bus Tracking System
-- Migration: V6__create_management_tables.sql
-- Description: Creates vehicle maintenance and emergency incident tables:
--              1. maintenance_records - Bus servicing, repair, and inspection logs
--              2. emergency_alerts    - Critical SOS alerts and incident dispatches
-- Database: PostgreSQL 16+
-- ============================================================================

-- Ensure uuid-ossp extension is available for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. Table: maintenance_records
-- Description: Vehicle service, inspection, repair, and overhaul records
-- ============================================================================
CREATE TABLE IF NOT EXISTS maintenance_records (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bus_id                  UUID NOT NULL,
    maintenance_type        VARCHAR(50) NOT NULL,
    description             TEXT NOT NULL,
    scheduled_date          DATE,
    completed_date          DATE,
    cost                    DECIMAL(10, 2),
    mechanic_name           VARCHAR(100),
    mechanic_contact        VARCHAR(20),
    status                  VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    next_maintenance_date   DATE,
    odometer_reading        DECIMAL(10, 2),
    notes                   TEXT,
    created_by              UUID,
    created_at              TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_maintenance_records_bus FOREIGN KEY (bus_id) REFERENCES buses (id) ON DELETE CASCADE,
    CONSTRAINT fk_maintenance_records_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_maintenance_records_type CHECK (maintenance_type IN ('ROUTINE', 'REPAIR', 'INSPECTION', 'EMERGENCY', 'OVERHAUL')),
    CONSTRAINT chk_maintenance_records_status CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT chk_maintenance_records_cost CHECK (cost IS NULL OR cost >= 0),
    CONSTRAINT chk_maintenance_records_odometer CHECK (odometer_reading IS NULL OR odometer_reading >= 0)
);

-- ============================================================================
-- 2. Table: emergency_alerts
-- Description: SOS and critical incident alerts raised by drivers or system
-- ============================================================================
CREATE TABLE IF NOT EXISTS emergency_alerts (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bus_id              UUID,
    driver_id           UUID,
    trip_id             UUID,
    alert_type          VARCHAR(30) NOT NULL,
    severity            VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    description         TEXT,
    latitude            DECIMAL(10, 7),
    longitude           DECIMAL(10, 7),
    speed_at_alert      DECIMAL(6, 2),
    resolved            BOOLEAN NOT NULL DEFAULT FALSE,
    resolved_by         UUID,
    resolved_at         TIMESTAMP,
    resolution_notes    TEXT,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_emergency_alerts_bus FOREIGN KEY (bus_id) REFERENCES buses (id) ON DELETE SET NULL,
    CONSTRAINT fk_emergency_alerts_driver FOREIGN KEY (driver_id) REFERENCES drivers (id) ON DELETE SET NULL,
    CONSTRAINT fk_emergency_alerts_trip FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE SET NULL,
    CONSTRAINT fk_emergency_alerts_resolved_by FOREIGN KEY (resolved_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_emergency_alerts_type CHECK (alert_type IN ('SOS', 'BREAKDOWN', 'ACCIDENT', 'GPS_FAILURE', 'ROUTE_DEVIATION', 'OVERSPEED', 'LONG_STOP', 'MEDICAL', 'OTHER')),
    CONSTRAINT chk_emergency_alerts_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    CONSTRAINT chk_emergency_alerts_latitude CHECK (latitude IS NULL OR (latitude BETWEEN -90.0 AND 90.0)),
    CONSTRAINT chk_emergency_alerts_longitude CHECK (longitude IS NULL OR (longitude BETWEEN -180.0 AND 180.0)),
    CONSTRAINT chk_emergency_alerts_speed CHECK (speed_at_alert IS NULL OR speed_at_alert >= 0)
);

-- ============================================================================
-- Indexes for Performance
-- Note: Primary lookup indexes for status, bus, dates, type, severity, and resolved
-- are managed in V9__create_indexes.sql.
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_maintenance_created_by ON maintenance_records (created_by);
CREATE INDEX IF NOT EXISTS idx_emergency_resolved_by ON emergency_alerts (resolved_by);

-- ============================================================================
-- Triggers for updated_at Automation
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_maintenance_records_updated_at ON maintenance_records;
CREATE TRIGGER trg_maintenance_records_updated_at
    BEFORE UPDATE ON maintenance_records
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();

-- ============================================================================
-- Table Comments
-- ============================================================================
COMMENT ON TABLE maintenance_records IS 'Vehicle maintenance, inspection, repair, and overhaul records for fleet buses';
COMMENT ON TABLE emergency_alerts IS 'Emergency SOS and incident alerts reported by drivers, onboard sensors, or monitoring systems';

-- ============================================================================
-- Column Comments: maintenance_records
-- ============================================================================
COMMENT ON COLUMN maintenance_records.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN maintenance_records.bus_id IS 'Foreign key referencing the serviced bus in buses(id)';
COMMENT ON COLUMN maintenance_records.maintenance_type IS 'Category: ROUTINE, REPAIR, INSPECTION, EMERGENCY, OVERHAUL';
COMMENT ON COLUMN maintenance_records.description IS 'Detailed description of the maintenance or service required';
COMMENT ON COLUMN maintenance_records.scheduled_date IS 'Planned calendar date for the maintenance work';
COMMENT ON COLUMN maintenance_records.completed_date IS 'Actual calendar date when maintenance work was completed';
COMMENT ON COLUMN maintenance_records.cost IS 'Total monetary cost of the maintenance work in decimal currency';
COMMENT ON COLUMN maintenance_records.mechanic_name IS 'Name of the mechanic or service shop performing the maintenance';
COMMENT ON COLUMN maintenance_records.mechanic_contact IS 'Phone number or contact information for the service technician';
COMMENT ON COLUMN maintenance_records.status IS 'Current workflow state: SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED';
COMMENT ON COLUMN maintenance_records.next_maintenance_date IS 'Recommended next service date based on maintenance schedule';
COMMENT ON COLUMN maintenance_records.odometer_reading IS 'Vehicle odometer mileage recorded at the time of service';
COMMENT ON COLUMN maintenance_records.notes IS 'Additional technician observations, part replacement notes, or comments';
COMMENT ON COLUMN maintenance_records.created_by IS 'Foreign key referencing the user who logged this record in users(id)';
COMMENT ON COLUMN maintenance_records.created_at IS 'Timestamp when the maintenance record was created';
COMMENT ON COLUMN maintenance_records.updated_at IS 'Timestamp when the maintenance record was last modified';

-- ============================================================================
-- Column Comments: emergency_alerts
-- ============================================================================
COMMENT ON COLUMN emergency_alerts.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN emergency_alerts.bus_id IS 'Optional foreign key referencing the vehicle involved in buses(id)';
COMMENT ON COLUMN emergency_alerts.driver_id IS 'Optional foreign key referencing the driver who raised or experienced the alert in drivers(id)';
COMMENT ON COLUMN emergency_alerts.trip_id IS 'Optional foreign key referencing the active trip in trips(id)';
COMMENT ON COLUMN emergency_alerts.alert_type IS 'Incident classification: SOS, BREAKDOWN, ACCIDENT, GPS_FAILURE, ROUTE_DEVIATION, OVERSPEED, LONG_STOP, MEDICAL, OTHER';
COMMENT ON COLUMN emergency_alerts.severity IS 'Urgency severity level: LOW, MEDIUM, HIGH, CRITICAL';
COMMENT ON COLUMN emergency_alerts.description IS 'Detailed narrative or automatic diagnostic summary of the incident';
COMMENT ON COLUMN emergency_alerts.latitude IS 'Geographic latitude at time of emergency alert (-90.0 to 90.0)';
COMMENT ON COLUMN emergency_alerts.longitude IS 'Geographic longitude at time of emergency alert (-180.0 to 180.0)';
COMMENT ON COLUMN emergency_alerts.speed_at_alert IS 'Vehicle speed in km/h at the time the alert was triggered';
COMMENT ON COLUMN emergency_alerts.resolved IS 'Flag indicating whether the emergency incident has been resolved';
COMMENT ON COLUMN emergency_alerts.resolved_by IS 'Foreign key referencing the administrator/dispatcher who resolved the alert in users(id)';
COMMENT ON COLUMN emergency_alerts.resolved_at IS 'Timestamp when the incident alert was marked resolved';
COMMENT ON COLUMN emergency_alerts.resolution_notes IS 'Documentation of actions taken to resolve the incident';
COMMENT ON COLUMN emergency_alerts.created_at IS 'Timestamp when the emergency alert was initiated';
