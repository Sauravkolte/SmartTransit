# SmartTransit — Database

PostgreSQL 16 database schemas, migrations, and seed data.

## Tables

| Table | Description |
|---|---|
| `users` | All system users (admin, driver, passenger) |
| `roles` | System roles (ROLE_ADMIN, ROLE_DRIVER, ROLE_PASSENGER) |
| `user_roles` | Many-to-many user ↔ role mapping |
| `drivers` | Driver profiles, license info, assignments |
| `passengers` | Passenger profiles, preferences |
| `buses` | Bus fleet with status and current location |
| `routes` | Transit routes with source/destination |
| `stops` | Geographic bus stops |
| `route_stops` | Ordered stops within routes (join table) |
| `trips` | Trip records with lifecycle state |
| `bus_locations` | Historical GPS location data |
| `gps_logs` | Raw GPS data per trip |
| `driver_assignments` | Driver ↔ bus assignment history |
| `bus_assignments` | Bus ↔ route assignment history |
| `maintenance_records` | Bus maintenance history |
| `emergency_alerts` | SOS, breakdown, accident records |
| `notifications` | User notifications |
| `favorites` | Passenger saved routes/stops/buses |
| `feedback` | Passenger ratings and comments |
| `audit_logs` | Admin action audit trail |
| `system_settings` | Configurable system parameters |

## Migration Strategy

Using **Flyway** for versioned migrations:

```
V1__initial_schema.sql     — Core tables
V2__seed_roles.sql         — Insert default roles
V3__seed_admin_user.sql    — Default admin account
V4__seed_sample_data.sql   — Sample routes, stops, buses
```

Migrations are in `backend/src/main/resources/db/migration/`
