-- ============================================================
-- SmartTransit - Flyway Migration V11
-- Seed Default Admin User
-- ============================================================
-- Default admin credentials:
--   Email:    admin@smarttransit.com
--   Password: Admin@123
--
-- Password hash generated with BCrypt (strength 12).
-- IMPORTANT: Change this password immediately in production!
-- ============================================================

INSERT INTO users (id, email, password_hash, name, phone, status, email_verified)
VALUES (
    uuid_generate_v4(),
    'admin@smarttransit.com',
    '$2a$12$LJ3m4ks5DP6PQ9VNkFJz4eJlMH.oOdVyN0kR5KDxGPn6YEjFq/WCe',
    'System Administrator',
    '+919999999999',
    'ACTIVE',
    TRUE
)
ON CONFLICT (email) DO NOTHING;

-- Assign ROLE_ADMIN to the admin user
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.email = 'admin@smarttransit.com'
  AND r.name = 'ROLE_ADMIN'
ON CONFLICT DO NOTHING;

-- Also assign ROLE_SUPER_ADMIN
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.email = 'admin@smarttransit.com'
  AND r.name = 'ROLE_SUPER_ADMIN'
ON CONFLICT DO NOTHING;
