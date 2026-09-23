-- ============================================================================
-- SmartTransit Bus Tracking System
-- Migration: V5__create_assignment_tables.sql
-- Description: Creates assignment tracking tables for driver shifts and bus-to-route
--              allocations:
--              1. driver_assignments - Driver scheduling to buses and routes
--              2. bus_assignments    - Vehicle allocation to transit routes
-- Database: PostgreSQL 16+
-- ============================================================================

-- Ensure uuid-ossp extension is available for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. Table: driver_assignments
-- Description: Tracks driver shift assignments to buses and routes
-- ============================================================================
CREATE TABLE IF NOT EXISTS driver_assignments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    driver_id       UUID NOT NULL,
    bus_id          UUID,
    route_id        UUID,
    start_date      DATE NOT NULL,
    end_date        DATE,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    assigned_by     UUID,
    notes           TEXT,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_driver_assignments_driver FOREIGN KEY (driver_id) REFERENCES drivers (id) ON DELETE CASCADE,
    CONSTRAINT fk_driver_assignments_bus FOREIGN KEY (bus_id) REFERENCES buses (id) ON DELETE SET NULL,
    CONSTRAINT fk_driver_assignments_route FOREIGN KEY (route_id) REFERENCES routes (id) ON DELETE SET NULL,
    CONSTRAINT fk_driver_assignments_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_driver_assignments_status CHECK (status IN ('ACTIVE', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT chk_driver_assignments_date_range CHECK (end_date IS NULL OR end_date >= start_date)
);

-- ============================================================================
-- 2. Table: bus_assignments
-- Description: Tracks bus vehicle allocations to operational routes
-- ============================================================================
CREATE TABLE IF NOT EXISTS bus_assignments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bus_id          UUID NOT NULL,
    route_id        UUID NOT NULL,
    start_date      DATE NOT NULL,
    end_date        DATE,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    assigned_by     UUID,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_bus_assignments_bus FOREIGN KEY (bus_id) REFERENCES buses (id) ON DELETE CASCADE,
    CONSTRAINT fk_bus_assignments_route FOREIGN KEY (route_id) REFERENCES routes (id) ON DELETE CASCADE,
    CONSTRAINT fk_bus_assignments_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_bus_assignments_status CHECK (status IN ('ACTIVE', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT chk_bus_assignments_date_range CHECK (end_date IS NULL OR end_date >= start_date)
);

-- ============================================================================
-- Indexes for Performance
-- Note: Composite (entity_id, status) indexes are created in V9__create_indexes.sql
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_driver_assignments_assigned_by ON driver_assignments (assigned_by);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_dates ON driver_assignments (start_date, end_date);

CREATE INDEX IF NOT EXISTS idx_bus_assignments_assigned_by ON bus_assignments (assigned_by);
CREATE INDEX IF NOT EXISTS idx_bus_assignments_dates ON bus_assignments (start_date, end_date);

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

DROP TRIGGER IF EXISTS trg_driver_assignments_updated_at ON driver_assignments;
CREATE TRIGGER trg_driver_assignments_updated_at
    BEFORE UPDATE ON driver_assignments
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_bus_assignments_updated_at ON bus_assignments;
CREATE TRIGGER trg_bus_assignments_updated_at
    BEFORE UPDATE ON bus_assignments
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();

-- ============================================================================
-- Table Comments
-- ============================================================================
COMMENT ON TABLE driver_assignments IS 'Driver assignment records linking drivers to buses, routes, and duty schedules';
COMMENT ON TABLE bus_assignments IS 'Bus allocation records assigning physical transit vehicles to active routes';

-- ============================================================================
-- Column Comments: driver_assignments
-- ============================================================================
COMMENT ON COLUMN driver_assignments.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN driver_assignments.driver_id IS 'Foreign key referencing drivers(id)';
COMMENT ON COLUMN driver_assignments.bus_id IS 'Optional foreign key referencing buses(id) assigned to driver';
COMMENT ON COLUMN driver_assignments.route_id IS 'Optional foreign key referencing routes(id) assigned to driver';
COMMENT ON COLUMN driver_assignments.start_date IS 'Effective start date of the driver assignment';
COMMENT ON COLUMN driver_assignments.end_date IS 'Optional effective end date of the driver assignment';
COMMENT ON COLUMN driver_assignments.status IS 'Assignment status: ACTIVE, COMPLETED, or CANCELLED';
COMMENT ON COLUMN driver_assignments.assigned_by IS 'Foreign key referencing users(id) of admin/dispatcher who made the assignment';
COMMENT ON COLUMN driver_assignments.notes IS 'Optional operational notes, shift instructions, or comments';
COMMENT ON COLUMN driver_assignments.created_at IS 'Record creation timestamp';
COMMENT ON COLUMN driver_assignments.updated_at IS 'Record last modification timestamp';

-- ============================================================================
-- Column Comments: bus_assignments
-- ============================================================================
COMMENT ON COLUMN bus_assignments.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN bus_assignments.bus_id IS 'Foreign key referencing buses(id) allocated to route';
COMMENT ON COLUMN bus_assignments.route_id IS 'Foreign key referencing routes(id) to which bus is deployed';
COMMENT ON COLUMN bus_assignments.start_date IS 'Effective start date of vehicle deployment on route';
COMMENT ON COLUMN bus_assignments.end_date IS 'Optional effective end date of vehicle deployment on route';
COMMENT ON COLUMN bus_assignments.status IS 'Assignment status: ACTIVE, COMPLETED, or CANCELLED';
COMMENT ON COLUMN bus_assignments.assigned_by IS 'Foreign key referencing users(id) of admin/dispatcher who created assignment';
COMMENT ON COLUMN bus_assignments.created_at IS 'Record creation timestamp';
COMMENT ON COLUMN bus_assignments.updated_at IS 'Record last modification timestamp';
