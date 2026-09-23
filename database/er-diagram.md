# SmartTransit — Entity Relationship Diagram

## Database Overview

- **Database**: PostgreSQL 16
- **Total Tables**: 21
- **Migration Tool**: Flyway
- **Primary Keys**: UUID (entities), BIGSERIAL (high-volume logs), SERIAL (lookups)

---

## ER Diagram

```mermaid
erDiagram
    users {
        UUID id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR name
        VARCHAR phone UK
        VARCHAR status
        BOOLEAN deleted
        TIMESTAMP created_at
    }

    roles {
        SERIAL id PK
        VARCHAR name UK
        VARCHAR description
    }

    user_roles {
        UUID user_id FK
        INT role_id FK
    }

    passengers {
        UUID id PK
        UUID user_id FK,UK
        VARCHAR preferred_language
        BOOLEAN notification_enabled
    }

    drivers {
        UUID id PK
        UUID user_id FK,UK
        VARCHAR license_number UK
        DATE license_expiry
        VARCHAR status
        UUID assigned_bus_id FK
        BOOLEAN deleted
    }

    buses {
        UUID id PK
        VARCHAR registration_number UK
        VARCHAR bus_number UK
        VARCHAR bus_type
        INT capacity
        VARCHAR status
        DECIMAL current_latitude
        DECIMAL current_longitude
        DECIMAL current_speed
        BOOLEAN deleted
    }

    routes {
        UUID id PK
        VARCHAR route_number UK
        VARCHAR route_name
        VARCHAR source
        VARCHAR destination
        DECIMAL distance_km
        INT estimated_duration_minutes
        VARCHAR status
        BOOLEAN deleted
    }

    stops {
        UUID id PK
        VARCHAR stop_name
        VARCHAR stop_code UK
        DECIMAL latitude
        DECIMAL longitude
        VARCHAR status
        BOOLEAN deleted
    }

    route_stops {
        UUID id PK
        UUID route_id FK
        UUID stop_id FK
        INT sequence_number
        DECIMAL distance_from_start_km
        INT estimated_time_from_start_min
    }

    trips {
        UUID id PK
        UUID bus_id FK
        UUID driver_id FK
        UUID route_id FK
        VARCHAR status
        TIMESTAMP scheduled_start_time
        TIMESTAMP actual_start_time
        TIMESTAMP actual_end_time
        DECIMAL distance_travelled_km
    }

    bus_locations {
        BIGSERIAL id PK
        UUID bus_id
        UUID trip_id
        DECIMAL latitude
        DECIMAL longitude
        DECIMAL speed
        TIMESTAMP recorded_at
    }

    gps_logs {
        BIGSERIAL id PK
        UUID bus_id
        UUID driver_id
        UUID trip_id
        DECIMAL latitude
        DECIMAL longitude
        DECIMAL speed
        TIMESTAMP recorded_at
    }

    driver_assignments {
        UUID id PK
        UUID driver_id FK
        UUID bus_id FK
        UUID route_id FK
        DATE start_date
        VARCHAR status
    }

    bus_assignments {
        UUID id PK
        UUID bus_id FK
        UUID route_id FK
        DATE start_date
        VARCHAR status
    }

    maintenance_records {
        UUID id PK
        UUID bus_id FK
        VARCHAR maintenance_type
        VARCHAR status
        DATE scheduled_date
        DECIMAL cost
    }

    emergency_alerts {
        UUID id PK
        UUID bus_id FK
        UUID driver_id FK
        UUID trip_id FK
        VARCHAR alert_type
        VARCHAR severity
        BOOLEAN resolved
    }

    notifications {
        UUID id PK
        UUID user_id FK
        VARCHAR title
        TEXT message
        VARCHAR type
        BOOLEAN is_read
    }

    favorites {
        UUID id PK
        UUID user_id FK
        VARCHAR entity_type
        UUID entity_id
    }

    feedback {
        UUID id PK
        UUID trip_id FK
        UUID passenger_id FK
        UUID bus_id FK
        UUID driver_id FK
        INT rating
    }

    audit_logs {
        BIGSERIAL id PK
        UUID user_id FK
        VARCHAR action
        VARCHAR entity_type
        JSONB old_value
        JSONB new_value
    }

    system_settings {
        SERIAL id PK
        VARCHAR setting_key UK
        TEXT setting_value
        VARCHAR data_type
    }

    %% Relationships

    users ||--o{ user_roles : "has"
    roles ||--o{ user_roles : "assigned to"

    users ||--o| passengers : "is"
    users ||--o| drivers : "is"

    drivers }o--o| buses : "assigned to"

    routes ||--o{ route_stops : "contains"
    stops ||--o{ route_stops : "part of"

    buses ||--o{ trips : "used in"
    drivers ||--o{ trips : "drives"
    routes ||--o{ trips : "follows"

    buses ||--o{ bus_locations : "tracked at"
    trips ||--o{ bus_locations : "recorded during"

    buses ||--o{ maintenance_records : "serviced"
    buses ||--o{ emergency_alerts : "reported"
    drivers ||--o{ emergency_alerts : "triggered"
    trips ||--o{ emergency_alerts : "occurred during"

    drivers ||--o{ driver_assignments : "assigned"
    buses ||--o{ driver_assignments : "assigned"
    routes ||--o{ driver_assignments : "assigned"

    buses ||--o{ bus_assignments : "assigned"
    routes ||--o{ bus_assignments : "assigned"

    users ||--o{ notifications : "receives"
    users ||--o{ favorites : "saves"

    trips ||--o{ feedback : "rated"
    users ||--o{ feedback : "gives"

    users ||--o{ audit_logs : "performed"
```

---

## Table Summary

| # | Table | PK Type | Description | Est. Rows |
|---|---|---|---|---|
| 1 | `users` | UUID | All system users | 100s |
| 2 | `roles` | SERIAL | System roles (4) | 4 |
| 3 | `user_roles` | Composite | User ↔ role mapping | 100s |
| 4 | `passengers` | UUID | Passenger profiles | 100s |
| 5 | `drivers` | UUID | Driver profiles + license | 10s |
| 6 | `buses` | UUID | Bus fleet | 10s |
| 7 | `routes` | UUID | Transit routes | 10s |
| 8 | `stops` | UUID | Geographic stops | 100s |
| 9 | `route_stops` | UUID | Ordered stops per route | 100s |
| 10 | `trips` | UUID | Trip lifecycle records | 1000s |
| 11 | `bus_locations` | BIGSERIAL | Historical GPS positions | **Millions** |
| 12 | `gps_logs` | BIGSERIAL | Raw GPS from driver app | **Millions** |
| 13 | `driver_assignments` | UUID | Assignment history | 100s |
| 14 | `bus_assignments` | UUID | Bus ↔ route history | 100s |
| 15 | `maintenance_records` | UUID | Maintenance history | 100s |
| 16 | `emergency_alerts` | UUID | Emergency incidents | 10s |
| 17 | `notifications` | UUID | User notifications | 1000s |
| 18 | `favorites` | UUID | Saved routes/stops/buses | 100s |
| 19 | `feedback` | UUID | Trip ratings/comments | 100s |
| 20 | `audit_logs` | BIGSERIAL | Admin action trail | 1000s |
| 21 | `system_settings` | SERIAL | Configuration params | 10s |

## Key Design Decisions

1. **UUID for entities, BIGSERIAL for logs** — UUIDs prevent enumeration attacks and work well for distributed systems; BIGSERIAL is faster for high-volume append-only tables.

2. **No FK on bus_locations/gps_logs** — These tables receive thousands of inserts per minute. Foreign key checks would slow writes. Data integrity is enforced at the application layer.

3. **Soft delete on core entities** — `deleted` + `deleted_at` preserves historical data. Partial indexes (`WHERE deleted = FALSE`) ensure query performance.

4. **JSONB for audit logs** — `old_value` and `new_value` as JSONB allows flexible auditing without schema changes per entity.

5. **Trigram indexes** — `pg_trgm` on name fields enables fuzzy text search (e.g., "find stop matching 'krant'").

6. **Check constraints everywhere** — Status enums, coordinate ranges, rating bounds, speed non-negativity — all enforced at the database level.
