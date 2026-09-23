-- ============================================================================
-- SmartTransit Bus Tracking System
-- Migration: V8__create_system_tables.sql
-- Description: Creates audit logging and system settings tables:
--              1. audit_logs       - Comprehensive audit trail for system and admin actions
--              2. system_settings  - Key-value platform configuration parameters
-- Database: PostgreSQL 16+
-- ============================================================================

-- Ensure uuid-ossp extension is available for UUID foreign keys
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. Table: audit_logs
-- Description: Records audit events for administrative operations and system modifications
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    user_id         UUID,
    action          VARCHAR(50) NOT NULL,
    entity_type     VARCHAR(50) NOT NULL,
    entity_id       VARCHAR(100),
    old_value       JSONB,
    new_value       JSONB,
    ip_address      VARCHAR(45),
    user_agent      VARCHAR(500),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_audit_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);

-- ============================================================================
-- 2. Table: system_settings
-- Description: Configurable platform settings with typed validation
-- ============================================================================
CREATE TABLE IF NOT EXISTS system_settings (
    id              SERIAL PRIMARY KEY,
    setting_key     VARCHAR(100) NOT NULL,
    setting_value   TEXT NOT NULL,
    data_type       VARCHAR(20) NOT NULL DEFAULT 'STRING',
    description     VARCHAR(500),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_by      UUID,

    CONSTRAINT uq_system_settings_key UNIQUE (setting_key),
    CONSTRAINT fk_system_settings_updated_by FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_system_settings_data_type CHECK (data_type IN ('STRING', 'INTEGER', 'DECIMAL', 'BOOLEAN', 'JSON'))
);

-- ============================================================================
-- Trigger: Automated updated_at for system_settings
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_system_settings_updated_at ON system_settings;
CREATE TRIGGER trg_system_settings_updated_at
    BEFORE UPDATE ON system_settings
    FOR EACH ROW
    EXECUTE FUNCTION trigger_set_updated_at();

-- ============================================================================
-- Table Comments
-- ============================================================================
COMMENT ON TABLE audit_logs IS 'Tracks security events, administrative updates, and domain changes for compliance and accountability';
COMMENT ON TABLE system_settings IS 'Global platform configuration key-value pairs with validation and type metadata';

-- ============================================================================
-- Column Comments: audit_logs
-- ============================================================================
COMMENT ON COLUMN audit_logs.id IS 'Autoincrementing 64-bit integer primary key';
COMMENT ON COLUMN audit_logs.user_id IS 'UUID of user who performed the action, referencing users(id); NULL for unauthenticated or system actions';
COMMENT ON COLUMN audit_logs.action IS 'Operation performed (e.g. CREATE, UPDATE, DELETE, LOGIN, LOGOUT, STATUS_CHANGE)';
COMMENT ON COLUMN audit_logs.entity_type IS 'Domain entity impacted (e.g. USER, BUS, DRIVER, ROUTE, TRIP)';
COMMENT ON COLUMN audit_logs.entity_id IS 'String or UUID identifier of the affected entity';
COMMENT ON COLUMN audit_logs.old_value IS 'Pre-modification state stored as JSONB for diffing';
COMMENT ON COLUMN audit_logs.new_value IS 'Post-modification state stored as JSONB for audit inspection';
COMMENT ON COLUMN audit_logs.ip_address IS 'Originating IPv4 or IPv6 address (supports IPv4-mapped IPv6 up to 45 chars)';
COMMENT ON COLUMN audit_logs.user_agent IS 'Client user agent string identifying the browser, device, or client app';
COMMENT ON COLUMN audit_logs.created_at IS 'Timestamp when the audit log record was generated';

-- ============================================================================
-- Column Comments: system_settings
-- ============================================================================
COMMENT ON COLUMN system_settings.id IS 'Autoincrementing 32-bit integer primary key';
COMMENT ON COLUMN system_settings.setting_key IS 'Unique configuration key identifier (e.g. app.transit.refresh_rate_ms)';
COMMENT ON COLUMN system_settings.setting_value IS 'String-serialized configuration value parsed according to data_type';
COMMENT ON COLUMN system_settings.data_type IS 'Expected data type of the setting value: STRING, INTEGER, DECIMAL, BOOLEAN, or JSON';
COMMENT ON COLUMN system_settings.description IS 'Human-readable description explaining the setting purpose and expected values';
COMMENT ON COLUMN system_settings.updated_at IS 'Timestamp when the setting was last modified';
COMMENT ON COLUMN system_settings.updated_by IS 'UUID of the administrator who last modified this setting, referencing users(id)';
