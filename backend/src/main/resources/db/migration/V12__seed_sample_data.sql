-- ============================================================
-- SmartTransit - Flyway Migration V12
-- Seed Sample Data for Development
-- ============================================================
-- Sample data based on Chhatrapati Sambhajinagar (Aurangabad)
-- city bus routes for realistic development and testing.
-- ============================================================

-- ========================
-- Sample Stops
-- ========================
INSERT INTO stops (id, stop_name, stop_code, latitude, longitude, address, landmark, status) VALUES
    ('a1000000-0000-0000-0000-000000000001', 'CIDCO Bus Stand',         'CIDCO',    19.8762, 75.3433, 'CIDCO, Chhatrapati Sambhajinagar', 'CIDCO N-4 Circle', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000002', 'Kranti Chowk',            'KRNTI',    19.8856, 75.3387, 'Kranti Chowk, Aurangabad', 'Kranti Chowk Circle', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000003', 'Mondha',                  'MONDH',    19.8882, 75.3294, 'Mondha Naka, Aurangabad', 'Mondha Market', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000004', 'Gulmandi',                'GULMD',    19.8911, 75.3241, 'Gulmandi, Aurangabad', 'Gulmandi Circle', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000005', 'Railway Station',         'RLYSR',    19.8680, 75.3210, 'Railway Station Road, Aurangabad', 'Aurangabad Railway Station', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000006', 'Central Bus Stand',       'CBS',      19.8762, 75.3180, 'Central Bus Stand, Aurangabad', 'CBS Main Gate', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000007', 'Jalna Road',              'JLNRD',    19.8790, 75.3550, 'Jalna Road, Aurangabad', 'Seven Hills Hospital', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000008', 'Beed Bypass',             'BDBPS',    19.8650, 75.3600, 'Beed Bypass Road, Aurangabad', 'Beed Bypass Chowk', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000009', 'Satara Parisar',          'STPRS',    19.8950, 75.3100, 'Satara Parisar, Aurangabad', 'Satara Deolai Road', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000010', 'Waluj MIDC',              'WALUJ',    19.8450, 75.2900, 'Waluj MIDC, Aurangabad', 'Waluj Industrial Area', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000011', 'Cantonment',              'CANTT',    19.8800, 75.3150, 'Cantonment Area, Aurangabad', 'Military Hospital', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000012', 'Pundliknagar',            'PNDLK',    19.8700, 75.3350, 'Pundliknagar, Aurangabad', 'Pundliknagar Stop', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000013', 'Shahganj',                'SHGNJ',    19.8930, 75.3200, 'Shahganj, Aurangabad', 'Shahganj Market', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000014', 'Connaught Place',         'CNPLS',    19.8850, 75.3250, 'Connaught Place, Aurangabad', 'Connaught Place Circle', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000015', 'Nirala Bazaar',           'NIRLA',    19.8920, 75.3270, 'Nirala Bazaar, Aurangabad', 'Nirala Bazaar Market', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000016', 'Osmanpura',               'OSMPRA',   19.8870, 75.3220, 'Osmanpura Circle, Aurangabad', 'Osmanpura Chowk', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000017', 'Aurangpura',              'AURGPR',   19.8900, 75.3160, 'Aurangpura, Aurangabad', 'Aurangpura Gate', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000018', 'City Chowk',              'CTYCHK',   19.8940, 75.3220, 'City Chowk, Aurangabad', 'City Chowk Center', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000019', 'TV Center',               'TVCTR',    19.8830, 75.3480, 'TV Center, Aurangabad', 'Doordarshan Kendra', 'ACTIVE'),
    ('a1000000-0000-0000-0000-000000000020', 'Airport Road',            'AIRRD',    19.8620, 75.3980, 'Airport Road, Aurangabad', 'Airport Chowk', 'ACTIVE') ON CONFLICT DO NOTHING;

-- ========================
-- Sample Routes
-- ========================
INSERT INTO routes (id, route_number, route_name, source, destination, description, distance_km, estimated_duration_minutes, status, color_code) VALUES
    ('b1000000-0000-0000-0000-000000000001', '101',  'CIDCO - Railway Station',        'CIDCO Bus Stand',   'Railway Station',    'Main city route connecting CIDCO to Railway Station via Kranti Chowk and Mondha', 8.5, 35, 'ACTIVE', '#4F46E5'),
    ('b1000000-0000-0000-0000-000000000002', '102',  'CIDCO - Central Bus Stand',      'CIDCO Bus Stand',   'Central Bus Stand',  'CIDCO to CBS via Gulmandi and Osmanpura', 9.2, 40, 'ACTIVE', '#059669'),
    ('b1000000-0000-0000-0000-000000000003', '205',  'Jalna Road - Waluj MIDC',        'Jalna Road',        'Waluj MIDC',         'Industrial route connecting Jalna Road to Waluj MIDC', 12.0, 50, 'ACTIVE', '#DC2626'),
    ('b1000000-0000-0000-0000-000000000004', '301',  'City Chowk - Airport',           'City Chowk',        'Airport Road',       'City center to Airport via TV Center', 10.5, 45, 'ACTIVE', '#D97706'),
    ('b1000000-0000-0000-0000-000000000005', '150',  'Satara - CBS Circular',          'Satara Parisar',    'Central Bus Stand',  'Circular route covering major city areas', 14.0, 55, 'ACTIVE', '#7C3AED') ON CONFLICT DO NOTHING;

-- ========================
-- Route Stops (ordered stops for each route)
-- ========================

-- Route 101: CIDCO → Railway Station
INSERT INTO route_stops (route_id, stop_id, sequence_number, distance_from_start_km, estimated_time_from_start_min) VALUES
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 1, 0.0, 0),     -- CIDCO Bus Stand
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000012', 2, 1.5, 5),     -- Pundliknagar
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000002', 3, 3.0, 12),    -- Kranti Chowk
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000003', 4, 4.5, 18),    -- Mondha
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000004', 5, 5.8, 23),    -- Gulmandi
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000014', 6, 6.5, 27),    -- Connaught Place
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000005', 7, 8.5, 35) ON CONFLICT DO NOTHING;    -- Railway Station

-- Route 102: CIDCO → Central Bus Stand
INSERT INTO route_stops (route_id, stop_id, sequence_number, distance_from_start_km, estimated_time_from_start_min) VALUES
    ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001', 1, 0.0, 0),     -- CIDCO Bus Stand
    ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000002', 2, 3.0, 12),    -- Kranti Chowk
    ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000004', 3, 5.5, 22),    -- Gulmandi
    ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000016', 4, 6.5, 27),    -- Osmanpura
    ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000011', 5, 7.8, 33),    -- Cantonment
    ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000006', 6, 9.2, 40) ON CONFLICT DO NOTHING;    -- Central Bus Stand

-- Route 205: Jalna Road → Waluj MIDC
INSERT INTO route_stops (route_id, stop_id, sequence_number, distance_from_start_km, estimated_time_from_start_min) VALUES
    ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000007', 1, 0.0, 0),     -- Jalna Road
    ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000008', 2, 3.0, 12),    -- Beed Bypass
    ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000002', 3, 5.5, 22),    -- Kranti Chowk
    ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000006', 4, 8.0, 35),    -- Central Bus Stand
    ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000010', 5, 12.0, 50) ON CONFLICT DO NOTHING;   -- Waluj MIDC

-- Route 301: City Chowk → Airport
INSERT INTO route_stops (route_id, stop_id, sequence_number, distance_from_start_km, estimated_time_from_start_min) VALUES
    ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000018', 1, 0.0, 0),     -- City Chowk
    ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000015', 2, 1.5, 6),     -- Nirala Bazaar
    ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000002', 3, 3.0, 12),    -- Kranti Chowk
    ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000019', 4, 5.5, 22),    -- TV Center
    ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000007', 5, 7.0, 30),    -- Jalna Road
    ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000020', 6, 10.5, 45) ON CONFLICT DO NOTHING;   -- Airport Road

-- Route 150: Satara → CBS Circular
INSERT INTO route_stops (route_id, stop_id, sequence_number, distance_from_start_km, estimated_time_from_start_min) VALUES
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000009', 1, 0.0, 0),     -- Satara Parisar
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000017', 2, 2.0, 8),     -- Aurangpura
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000013', 3, 3.5, 14),    -- Shahganj
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000018', 4, 5.0, 20),    -- City Chowk
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000004', 5, 6.5, 26),    -- Gulmandi
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000003', 6, 8.0, 32),    -- Mondha
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002', 7, 10.0, 40),   -- Kranti Chowk
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000012', 8, 11.5, 45),   -- Pundliknagar
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000006', 9, 14.0, 55) ON CONFLICT DO NOTHING;   -- Central Bus Stand

-- ========================
-- Sample Buses
-- ========================
INSERT INTO buses (id, registration_number, bus_number, bus_type, capacity, manufacturer, model, manufacturing_year, fuel_type, status) VALUES
    ('c1000000-0000-0000-0000-000000000001', 'MH-20-AB-1234', 'CSB-101', 'STANDARD',  52, 'Tata Motors',    'Starbus Ultra',  2022, 'DIESEL',   'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000002', 'MH-20-AB-1235', 'CSB-102', 'STANDARD',  52, 'Tata Motors',    'Starbus Ultra',  2022, 'DIESEL',   'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000003', 'MH-20-CD-2001', 'CSB-205', 'AC',        44, 'Ashok Leyland',  'Viking',         2023, 'DIESEL',   'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000004', 'MH-20-CD-2002', 'CSB-301', 'MINI',      32, 'Force Motors',   'Traveller',      2021, 'DIESEL',   'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000005', 'MH-20-EF-3001', 'CSB-150', 'STANDARD',  52, 'Tata Motors',    'Starbus EV',     2024, 'ELECTRIC', 'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000006', 'MH-20-EF-3002', 'CSB-103', 'DELUXE',    40, 'Volvo',          'B7RLE',          2023, 'DIESEL',   'INACTIVE'),
    ('c1000000-0000-0000-0000-000000000007', 'MH-20-GH-4001', 'CSB-206', 'STANDARD',  52, 'Ashok Leyland',  'Lynx Urban',     2022, 'CNG',      'MAINTENANCE'),
    ('c1000000-0000-0000-0000-000000000008', 'MH-20-GH-4002', 'CSB-302', 'MINI',      28, 'Force Motors',   'Traveller 26',   2020, 'DIESEL',   'ACTIVE') ON CONFLICT DO NOTHING;

-- ========================
-- Sample Driver Users & Profiles
-- ========================
-- Password for all sample drivers: Driver@123
-- BCrypt hash: $2a$12$8K8wFkL0RM5CjV3z5fXVm.Y7G3b4FQER0qVxR7OeJf.0gHkW2cKYi

INSERT INTO users (id, email, password_hash, name, phone, status, email_verified) VALUES
    ('d1000000-0000-0000-0000-000000000001', 'rajesh.patil@smarttransit.com',   '$2a$12$8K8wFkL0RM5CjV3z5fXVm.Y7G3b4FQER0qVxR7OeJf.0gHkW2cKYi', 'Rajesh Patil',   '+919876543001', 'ACTIVE', TRUE),
    ('d1000000-0000-0000-0000-000000000002', 'sunil.jadhav@smarttransit.com',   '$2a$12$8K8wFkL0RM5CjV3z5fXVm.Y7G3b4FQER0qVxR7OeJf.0gHkW2cKYi', 'Sunil Jadhav',   '+919876543002', 'ACTIVE', TRUE),
    ('d1000000-0000-0000-0000-000000000003', 'manoj.deshmukh@smarttransit.com', '$2a$12$8K8wFkL0RM5CjV3z5fXVm.Y7G3b4FQER0qVxR7OeJf.0gHkW2cKYi', 'Manoj Deshmukh', '+919876543003', 'ACTIVE', TRUE),
    ('d1000000-0000-0000-0000-000000000004', 'amit.shinde@smarttransit.com',    '$2a$12$8K8wFkL0RM5CjV3z5fXVm.Y7G3b4FQER0qVxR7OeJf.0gHkW2cKYi', 'Amit Shinde',    '+919876543004', 'ACTIVE', TRUE),
    ('d1000000-0000-0000-0000-000000000005', 'vikram.kulkarni@smarttransit.com','$2a$12$8K8wFkL0RM5CjV3z5fXVm.Y7G3b4FQER0qVxR7OeJf.0gHkW2cKYi', 'Vikram Kulkarni', '+919876543005', 'ACTIVE', TRUE) ON CONFLICT DO NOTHING;

-- Assign ROLE_DRIVER to all driver users
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.email IN (
    'rajesh.patil@smarttransit.com',
    'sunil.jadhav@smarttransit.com',
    'manoj.deshmukh@smarttransit.com',
    'amit.shinde@smarttransit.com',
    'vikram.kulkarni@smarttransit.com'
)
AND r.name = 'ROLE_DRIVER'
ON CONFLICT DO NOTHING;

-- Create driver profiles
INSERT INTO drivers (id, user_id, license_number, license_expiry, address, joining_date, experience_years, status, assigned_bus_id) VALUES
    ('e1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 'MH2020210012345', '2027-06-15', 'CIDCO N-5, Aurangabad',     '2020-03-15', 6, 'AVAILABLE', 'c1000000-0000-0000-0000-000000000001'),
    ('e1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000002', 'MH2020190054321', '2026-12-20', 'Pundliknagar, Aurangabad',   '2019-08-01', 7, 'AVAILABLE', 'c1000000-0000-0000-0000-000000000002'),
    ('e1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000003', 'MH2020220098765', '2028-03-10', 'Satara Parisar, Aurangabad', '2022-01-10', 4, 'AVAILABLE', 'c1000000-0000-0000-0000-000000000003'),
    ('e1000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000004', 'MH2020210067890', '2027-09-30', 'Waluj, Aurangabad',          '2021-06-20', 5, 'AVAILABLE', 'c1000000-0000-0000-0000-000000000004'),
    ('e1000000-0000-0000-0000-000000000005', 'd1000000-0000-0000-0000-000000000005', 'MH2020230011111', '2029-01-15', 'Jalna Road, Aurangabad',     '2023-02-01', 3, 'AVAILABLE', 'c1000000-0000-0000-0000-000000000005') ON CONFLICT DO NOTHING;

-- ========================
-- Sample Passenger Users
-- ========================
-- Password: Pass@123

INSERT INTO users (id, email, password_hash, name, phone, status, email_verified) VALUES
    ('f1000000-0000-0000-0000-000000000001', 'passenger1@example.com', '$2a$12$8K8wFkL0RM5CjV3z5fXVm.Y7G3b4FQER0qVxR7OeJf.0gHkW2cKYi', 'Priya Sharma',    '+919876543101', 'ACTIVE', TRUE),
    ('f1000000-0000-0000-0000-000000000002', 'passenger2@example.com', '$2a$12$8K8wFkL0RM5CjV3z5fXVm.Y7G3b4FQER0qVxR7OeJf.0gHkW2cKYi', 'Rahul Mahajan',   '+919876543102', 'ACTIVE', TRUE) ON CONFLICT DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.email IN ('passenger1@example.com', 'passenger2@example.com')
AND r.name = 'ROLE_PASSENGER'
ON CONFLICT DO NOTHING;

INSERT INTO passengers (user_id) VALUES
    ('f1000000-0000-0000-0000-000000000001'),
    ('f1000000-0000-0000-0000-000000000002') ON CONFLICT DO NOTHING;

-- ========================
-- Sample Bus Assignments (buses to routes)
-- ========================
INSERT INTO bus_assignments (bus_id, route_id, start_date, status) VALUES
    ('c1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', '2024-01-01', 'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', '2024-01-01', 'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000003', '2024-01-01', 'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000004', '2024-01-01', 'ACTIVE'),
    ('c1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', '2024-01-01', 'ACTIVE') ON CONFLICT DO NOTHING;

-- ========================
-- Sample System Settings
-- ========================
INSERT INTO system_settings (setting_key, setting_value, data_type, description) VALUES
    ('gps.update.interval.moving',     '5',     'INTEGER', 'GPS update interval in seconds when bus is moving'),
    ('gps.update.interval.stationary', '15',    'INTEGER', 'GPS update interval in seconds when bus is stationary'),
    ('bus.offline.warning.seconds',    '30',    'INTEGER', 'Seconds without GPS update before bus shows warning'),
    ('bus.offline.timeout.seconds',    '60',    'INTEGER', 'Seconds without GPS update before bus marked offline'),
    ('bus.speed.limit.kmh',            '60',    'INTEGER', 'Maximum allowed speed in km/h before overspeed alert'),
    ('route.deviation.threshold.km',   '0.5',   'DECIMAL', 'Distance in km from route path to trigger deviation alert'),
    ('eta.traffic.factor',             '1.2',   'DECIMAL', 'Traffic multiplication factor for ETA calculation (1.0 = no traffic)'),
    ('eta.stop.delay.seconds',         '30',    'INTEGER', 'Average delay at each stop in seconds for ETA calculation'),
    ('maintenance.reminder.days',      '7',     'INTEGER', 'Days before next maintenance to send reminder notification'),
    ('login.max.failed.attempts',      '5',     'INTEGER', 'Maximum failed login attempts before account lockout'),
    ('login.lockout.duration.minutes', '15',    'INTEGER', 'Account lockout duration in minutes after max failed attempts') ON CONFLICT DO NOTHING;
