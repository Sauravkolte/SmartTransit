-- ============================================================================
-- Migration: V1__create_core_tables.sql
-- Description: Creates foundational user and authentication tables for
--              the SmartTransit bus tracking system.
-- Tables:
--   1. roles       - System authorization roles (ROLE_ADMIN, ROLE_DRIVER, ROLE_PASSENGER)
--   2. users       - Core user account records with security and lifecycle state
--   3. user_roles  - Many-to-many junction mapping users to assigned roles
--   4. passengers  - Passenger profiles, preferences, and push notification tokens
-- ============================================================================

-- Enable UUID extension if not already present
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. ROLES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS roles (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE roles IS 'System authorization roles (e.g. ROLE_ADMIN, ROLE_DRIVER, ROLE_PASSENGER)';
COMMENT ON COLUMN roles.id IS 'Primary key identifier for role';
COMMENT ON COLUMN roles.name IS 'Unique authority name used in Spring Security';
COMMENT ON COLUMN roles.description IS 'Human-readable explanation of role responsibilities';
COMMENT ON COLUMN roles.created_at IS 'Timestamp when role was created';

-- ============================================================================
-- 2. USERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email                 VARCHAR(255) NOT NULL UNIQUE,
    password_hash         VARCHAR(255) NOT NULL,
    name                  VARCHAR(100) NOT NULL,
    phone                 VARCHAR(20) UNIQUE,
    avatar_url            VARCHAR(500),
    status                VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    email_verified        BOOLEAN NOT NULL DEFAULT FALSE,
    phone_verified        BOOLEAN NOT NULL DEFAULT FALSE,
    last_login            TIMESTAMP,
    failed_login_attempts INT NOT NULL DEFAULT 0,
    locked_until          TIMESTAMP,
    created_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    deleted               BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at            TIMESTAMP,

    CONSTRAINT chk_users_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING'))
);

COMMENT ON TABLE users IS 'Central identity table for all actors (passengers, drivers, admins)';
COMMENT ON COLUMN users.id IS 'Unique UUID primary key generated via uuid_generate_v4()';
COMMENT ON COLUMN users.email IS 'User login email address, unique across the system';
COMMENT ON COLUMN users.password_hash IS 'BCrypt/Argon2 encrypted password hash';
COMMENT ON COLUMN users.name IS 'Full legal name or display name';
COMMENT ON COLUMN users.phone IS 'Contact telephone number with country code';
COMMENT ON COLUMN users.avatar_url IS 'URL to stored profile image';
COMMENT ON COLUMN users.status IS 'Account state: ACTIVE, INACTIVE, SUSPENDED, PENDING';
COMMENT ON COLUMN users.email_verified IS 'Flag indicating whether email verification was completed';
COMMENT ON COLUMN users.phone_verified IS 'Flag indicating whether SMS phone verification was completed';
COMMENT ON COLUMN users.last_login IS 'Timestamp of the most recent successful authentication';
COMMENT ON COLUMN users.failed_login_attempts IS 'Consecutive failed login counter for brute force lockout';
COMMENT ON COLUMN users.locked_until IS 'Timestamp until which login attempts are rejected';
COMMENT ON COLUMN users.created_at IS 'Record creation timestamp';
COMMENT ON COLUMN users.updated_at IS 'Record last modification timestamp';
COMMENT ON COLUMN users.deleted IS 'Soft-delete flag';
COMMENT ON COLUMN users.deleted_at IS 'Timestamp when the account was marked deleted';

-- Indexes for users
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_deleted ON users(deleted);

-- ============================================================================
-- 3. USER_ROLES JUNCTION TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_roles (
    user_id UUID NOT NULL,
    role_id INT NOT NULL,

    PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

COMMENT ON TABLE user_roles IS 'Many-to-many junction table mapping users to security roles';
COMMENT ON COLUMN user_roles.user_id IS 'Foreign key referencing users table (cascades on delete)';
COMMENT ON COLUMN user_roles.role_id IS 'Foreign key referencing roles table (cascades on delete)';

-- Secondary index on role_id for reverse role-lookup queries
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);

-- ============================================================================
-- 4. PASSENGERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS passengers (
    id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id              UUID NOT NULL UNIQUE,
    preferred_language   VARCHAR(10) NOT NULL DEFAULT 'en',
    notification_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    fcm_token            VARCHAR(500),
    created_at           TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_passengers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

COMMENT ON TABLE passengers IS 'Profile, notification preferences, and mobile tokens for passengers';
COMMENT ON COLUMN passengers.id IS 'Unique UUID primary key';
COMMENT ON COLUMN passengers.user_id IS 'One-to-one foreign key referencing users table';
COMMENT ON COLUMN passengers.preferred_language IS 'ISO 639-1 language preference code (default en)';
COMMENT ON COLUMN passengers.notification_enabled IS 'Master toggle for push notifications';
COMMENT ON COLUMN passengers.fcm_token IS 'Firebase Cloud Messaging push notification token';
COMMENT ON COLUMN passengers.created_at IS 'Record creation timestamp';
COMMENT ON COLUMN passengers.updated_at IS 'Record last modification timestamp';

-- ============================================================================
-- 5. TRIGGER FOR UPDATED_AT AUTOMATION
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_passengers_updated_at ON passengers;
CREATE TRIGGER trg_passengers_updated_at
    BEFORE UPDATE ON passengers
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();
