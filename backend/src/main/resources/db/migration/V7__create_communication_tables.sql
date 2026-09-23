-- ============================================================================
-- SmartTransit Bus Tracking System
-- Migration: V7__create_communication_tables.sql
-- Description: Creates communication and passenger engagement tables:
--              1. notifications - User notifications and push alerts
--              2. favorites     - Saved passenger routes, buses, and stops
--              3. feedback      - Passenger ratings and feedback on trips
-- Database: PostgreSQL 16+
-- ============================================================================

-- Ensure uuid-ossp extension is available for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. Table: notifications
-- Description: System, trip, assignment, and emergency notifications for users
-- ============================================================================
CREATE TABLE IF NOT EXISTS notifications (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL,
    title           VARCHAR(200) NOT NULL,
    message         TEXT NOT NULL,
    type            VARCHAR(30) NOT NULL,
    reference_type  VARCHAR(50),
    reference_id    UUID,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    read_at         TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_notifications_type CHECK (type IN ('INFO', 'WARNING', 'ALERT', 'EMERGENCY', 'ASSIGNMENT', 'TRIP_UPDATE', 'SYSTEM'))
);

-- ============================================================================
-- 2. Table: favorites
-- Description: Passenger bookmarked routes, buses, and stops for quick access
-- ============================================================================
CREATE TABLE IF NOT EXISTS favorites (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL,
    entity_type     VARCHAR(20) NOT NULL,
    entity_id       UUID NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_favorites_entity_type CHECK (entity_type IN ('ROUTE', 'BUS', 'STOP')),
    CONSTRAINT uq_favorites_user_entity UNIQUE (user_id, entity_type, entity_id)
);

-- ============================================================================
-- 3. Table: feedback
-- Description: Passenger ratings and feedback for trips, buses, and drivers
-- ============================================================================
CREATE TABLE IF NOT EXISTS feedback (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id         UUID,
    passenger_id    UUID NOT NULL,
    bus_id          UUID,
    driver_id       UUID,
    rating          INT NOT NULL,
    comment         TEXT,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_feedback_trip FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE SET NULL,
    CONSTRAINT fk_feedback_passenger FOREIGN KEY (passenger_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_bus FOREIGN KEY (bus_id) REFERENCES buses (id) ON DELETE SET NULL,
    CONSTRAINT fk_feedback_driver FOREIGN KEY (driver_id) REFERENCES drivers (id) ON DELETE SET NULL,
    CONSTRAINT chk_feedback_rating CHECK (rating BETWEEN 1 AND 5)
);

-- ============================================================================
-- Table Comments
-- ============================================================================
COMMENT ON TABLE notifications IS 'User notifications for system updates, trip changes, assignments, and alerts';
COMMENT ON TABLE favorites IS 'Passenger favorite transit entities such as routes, buses, and stops';
COMMENT ON TABLE feedback IS 'Passenger ratings and reviews for completed transit trips, buses, and drivers';

-- ============================================================================
-- Column Comments: notifications
-- ============================================================================
COMMENT ON COLUMN notifications.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN notifications.user_id IS 'Recipient user ID referencing users(id)';
COMMENT ON COLUMN notifications.title IS 'Brief headline or title of the notification';
COMMENT ON COLUMN notifications.message IS 'Detailed body text of the notification';
COMMENT ON COLUMN notifications.type IS 'Notification classification: INFO, WARNING, ALERT, EMERGENCY, ASSIGNMENT, TRIP_UPDATE, SYSTEM';
COMMENT ON COLUMN notifications.reference_type IS 'Optional entity type related to notification (e.g. TRIP, ROUTE, BUS, EMERGENCY)';
COMMENT ON COLUMN notifications.reference_id IS 'Optional entity UUID associated with the notification';
COMMENT ON COLUMN notifications.is_read IS 'Read receipt flag indicating whether the user has viewed the notification';
COMMENT ON COLUMN notifications.read_at IS 'Timestamp when the notification was marked as read';
COMMENT ON COLUMN notifications.created_at IS 'Timestamp when the notification was generated';

-- ============================================================================
-- Column Comments: favorites
-- ============================================================================
COMMENT ON COLUMN favorites.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN favorites.user_id IS 'Owner user ID referencing users(id)';
COMMENT ON COLUMN favorites.entity_type IS 'Type of favorited transit entity: ROUTE, BUS, or STOP';
COMMENT ON COLUMN favorites.entity_id IS 'UUID of the referenced favorited entity (route_id, bus_id, or stop_id)';
COMMENT ON COLUMN favorites.created_at IS 'Timestamp when the entity was added to favorites';

-- ============================================================================
-- Column Comments: feedback
-- ============================================================================
COMMENT ON COLUMN feedback.id IS 'Primary key UUID generated via uuid_generate_v4()';
COMMENT ON COLUMN feedback.trip_id IS 'Optional reference to the rated trip referencing trips(id)';
COMMENT ON COLUMN feedback.passenger_id IS 'User ID of passenger who submitted the feedback referencing users(id)';
COMMENT ON COLUMN feedback.bus_id IS 'Optional reference to the rated vehicle referencing buses(id)';
COMMENT ON COLUMN feedback.driver_id IS 'Optional reference to the rated vehicle operator referencing drivers(id)';
COMMENT ON COLUMN feedback.rating IS 'Numerical rating score between 1 (poor) and 5 (excellent)';
COMMENT ON COLUMN feedback.comment IS 'Optional text feedback or detailed review comment';
COMMENT ON COLUMN feedback.created_at IS 'Timestamp when the feedback was submitted';
