# SmartTransit — System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                                 │
├──────────────┬──────────────────┬────────────────────────────────────┤
│ Admin Web    │ Passenger Web    │ Driver Android App                 │
│ (React)      │ (React)          │ (Java/MVVM)                       │
│ Desktop-first│ Mobile-first     │ Mobile-only                       │
└──────┬───────┴────────┬─────────┴──────────┬───────────────────────┘
       │                │                    │
       │    REST API    │    REST API        │ REST + GPS Data
       │    WebSocket   │    WebSocket       │ WebSocket
       │                │                    │
┌──────▼────────────────▼────────────────────▼───────────────────────┐
│                    NGINX REVERSE PROXY                              │
│              (SSL termination, load balancing)                      │
└──────────────────────────┬─────────────────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────────────────┐
│                  SPRING BOOT BACKEND (8080)                         │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐     │
│  │               Security Filter Chain                        │     │
│  │  CORS → Rate Limit → JWT Auth → Role Authorization         │     │
│  └────────────────────────────────────────────────────────────┘     │
│                                                                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │ Auth     │  │ Bus      │  │ Route    │  │ GPS/Tracking     │   │
│  │ Module   │  │ Module   │  │ Module   │  │ Module           │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────────┘   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │ Driver   │  │ Trip     │  │ ETA      │  │ Emergency        │   │
│  │ Module   │  │ Module   │  │ Engine   │  │ Module           │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────────┘   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │ Passenger│  │ Maint.   │  │ Notif.   │  │ Analytics/Report │   │
│  │ Module   │  │ Module   │  │ Module   │  │ Module           │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────────┘   │
│                                                                     │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐    │
│  │ WebSocket STOMP      │  │ Audit / Logging (AOP)            │    │
│  │ Message Broker       │  │                                  │    │
│  └──────────────────────┘  └──────────────────────────────────┘    │
└───────────┬────────────────────────────┬───────────────────────────┘
            │                            │
    ┌───────▼───────┐           ┌────────▼────────┐
    │  PostgreSQL   │           │     Redis       │
    │  16-alpine    │           │     7-alpine    │
    │               │           │                 │
    │ Persistent    │           │ • Latest bus    │
    │ data store:   │           │   locations     │
    │ • Users       │           │ • Active trips  │
    │ • Buses       │           │ • Rate limiting │
    │ • Drivers     │           │ • Session cache │
    │ • Routes      │           │                 │
    │ • Trips       │           └─────────────────┘
    │ • GPS History │
    │ • Audit Logs  │
    └───────────────┘
```

## Real-Time GPS Data Flow

```
Driver Phone (GPS Sensor)
       │
       ▼
┌─────────────────────────────┐
│ Android Foreground Service  │
│ (Fused Location Provider)   │
│                             │
│ Smart interval:             │
│   Moving:     3-5 sec       │
│   Stationary: 10-15 sec     │
│                             │
│ Offline:                    │
│   Store in Room DB          │
│   Sync when online          │
└──────────────┬──────────────┘
               │
               │  POST /api/v1/tracking/location
               │  Authorization: Bearer <jwt>
               ▼
┌──────────────────────────────┐
│ TrackingController           │
│  → Validate JWT + role       │
│  → Validate coordinates     │
│  → Check bus assignment      │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ TrackingService              │
│                              │
│  1. Redis SET latest loc     │──► Fast live queries
│  2. PostgreSQL INSERT async  │──► Historical records
│  3. Overspeed check          │──► Alert if > limit
│  4. Route deviation check    │──► Alert if off-route
│  5. Reset offline timer      │
│  6. Recalculate ETA          │
│  7. WebSocket broadcast      │
└──────────────┬───────────────┘
               │
               │  STOMP /topic/buses
               │  STOMP /topic/bus/{busId}
               ▼
┌─────────────────────────────────────┐
│ All Connected Clients               │
│                                     │
│  • Admin Dashboard → updates map    │
│  • Passenger Web   → updates map    │
│  • Passenger Mobile → updates map   │
└─────────────────────────────────────┘
```

## Module Architecture (Backend)

Each module follows the same layered pattern:

```
Controller (REST API)
    │
    │  DTOs (Request/Response)
    ▼
Service (Business Logic)
    │
    │  Entities
    ▼
Repository (Data Access)
    │
    ▼
Database (PostgreSQL/Redis)
```

**Key principles:**
- Controllers never touch entities directly — always DTOs
- Services contain all business logic and validation
- Repositories are thin JPA interfaces
- MapStruct handles DTO ↔ Entity mapping
- Cross-cutting concerns (audit, logging) handled by AOP

## WebSocket Topics

| Topic | Payload | Subscribers |
|---|---|---|
| `/topic/buses` | All active bus locations | Passenger map, Admin map |
| `/topic/bus/{busId}` | Single bus detailed update | Bus detail watchers |
| `/topic/admin/alerts` | Emergency/system alerts | Admin dashboard |
| `/topic/admin/dashboard` | Dashboard KPI changes | Admin dashboard |
| `/topic/route/{routeId}` | Route-specific updates | Route watchers |

## Security Architecture

```
Request → CORS Filter
            │
            ▼
        Rate Limiter (Redis-backed)
            │
            ▼
        JWT Authentication Filter
        ├── Extract Bearer token
        ├── Validate signature + expiry
        └── Set SecurityContext
            │
            ▼
        Role Authorization
        ├── /api/v1/admin/**  → ROLE_ADMIN
        ├── /api/v1/driver/** → ROLE_DRIVER
        ├── /api/v1/passenger/** → ROLE_PASSENGER
        └── /api/v1/auth/**  → permitAll
            │
            ▼
        Controller
```

## Database Strategy

| Data Type | Storage | Why |
|---|---|---|
| Latest bus location | **Redis** | Sub-millisecond reads for live map |
| GPS history | **PostgreSQL** | Persistent, queryable, indexed by time |
| User/bus/route data | **PostgreSQL** | Relational integrity, ACID |
| Rate limit counters | **Redis** | Fast atomic increments |
| Active trip state | **Redis** | Quick lookups during GPS processing |
