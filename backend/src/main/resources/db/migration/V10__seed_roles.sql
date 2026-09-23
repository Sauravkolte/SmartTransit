-- ============================================================
-- SmartTransit - Flyway Migration V10
-- Seed Default Roles
-- ============================================================

INSERT INTO roles (name, description) VALUES
    ('ROLE_ADMIN', 'System administrator with full access to manage buses, drivers, routes, trips, and system settings'),
    ('ROLE_DRIVER', 'Bus driver with access to trip management, GPS tracking, and emergency reporting'),
    ('ROLE_PASSENGER', 'Passenger with access to bus tracking, route search, favorites, and feedback'),
    ('ROLE_SUPER_ADMIN', 'Super administrator with unrestricted access to all system functions')
ON CONFLICT (name) DO NOTHING;
