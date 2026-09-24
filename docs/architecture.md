# SmartTransit — System Architecture & Design Document

## 1. High-Level System Architecture

SmartTransit is architectured as a modern, distributed public transit management system. It separates low-latency real-time ingestion from relational operations:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                CLIENT LAYER                                 │
├──────────────────────┬──────────────────────┬───────────────────────────────┤
│ Admin Operations Web │ Passenger Portal Web │ Driver Android Mobile App     │
│ (React 18 + Leaflet) │ (React 18 + Leaflet) │ (Java / MVVM / Room SQLite)   │
│ Live GIS & Dispatch  │ Live ETAs & Search   │ Background GPS Tracking & SOS │
└──────────┬───────────┴──────────┬───────────┴───────────────┬───────────────┘
           │                      │                           │
           │  REST API            │  REST API                 │  REST API
           │  WebSocket STOMP     │  WebSocket STOMP          │  (Single / Batch Ingest)
           │                      │                           │
┌──────────▼──────────────────────▼───────────────────────────▼───────────────┐
│                    NGINX ENTERPRISE REVERSE PROXY GATEWAY                   │
│       • Port 80/443 SSL Termination                                         │
│       • Gzip Compression for JSON & Bundled Assets                          │
│       • WebSocket Upgrade Handshake Handling                                │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                    SPRING BOOT 3.3.4 BACKEND ENGINE (8080)                  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                    Security Filter & RBAC Gate                        │  │
│  │    CORS → Rate Limiter → JWT Authentication → Role Authorization      │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ┌──────────────────┐ ┌──────────────────┐ ┌─────────────────────────────┐  │
│  │ Auth & Users     │ │ Fleet Management │ │ Route & Stop Sequencing     │  │
│  └──────────────────┘ └──────────────────┘ └─────────────────────────────┘  │
│  ┌──────────────────┐ ┌──────────────────┐ ┌─────────────────────────────┐  │
│  │ Driver Operations│ │ Trip Dispatcher  │ │ Real-Time Telemetry Engine  │  │
│  └──────────────────┘ └──────────────────┘ └─────────────────────────────┘  │
│  ┌──────────────────┐ ┌──────────────────┐ ┌─────────────────────────────┐  │
│  │ Predictive ETAs  │ │ Emergency SOS    │ │ Fleet Maintenance Workorders│  │
│  └──────────────────┘ └──────────────────┘ └─────────────────────────────┘  │
│  ┌──────────────────┐ ┌──────────────────┐ ┌─────────────────────────────┐  │
│  │ Multi-Channel Not│ │ Analytics & BI   │ │ System Settings & Audit Log │  │
│  └──────────────────┘ └──────────────────┘ └─────────────────────────────┘  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │              WebSocket STOMP Message Broker (/ws/tracking)            │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└───────────────────────────┬───────────────────────────────┬─────────────────┘
                            │                               │
                ┌───────────▼───────────┐       ┌───────────▼───────────┐
                │     PostgreSQL 16     │       │        Redis 7        │
                ├───────────────────────┤       ├───────────────────────┤
                │ Relational ACID:      │       │ Low-Latency Cache:    │
                │ • Users & Credentials │       │ • Latest Bus Position │
                │ • Buses & Fleets      │       │ • Real-time ETAs      │
                │ • Routes, Stops, Trips│       │ • Trip Progress Cache │
                │ • GPS Trajectory Logs │       │ • STOMP Pub/Sub State │
                │ • Audit Trails        │       │ • Rate Limit Counters │
                └───────────────────────┘       └───────────────────────┘
```

---

## 2. Real-Time Telemetry Streaming Pipeline

Unlike traditional architectures that overload relational databases with high-frequency location updates, SmartTransit uses a **hybrid cache/store model**:

```
Driver Smartphone (GPS Sensor)
       │
       ▼
┌─────────────────────────────────┐
│ Android Foreground Service      │
│ (FusedLocationProviderClient)   │
│                                 │
│ Intelligent GPS Filtering:      │
│  • Moving: Every 3 sec          │
│  • Stationary: Every 15 sec     │
│  • Jitter Clamp: < 35m accuracy │
│  • Offline: Buffer in Room DB   │
└────────────────┬────────────────┘
                 │
                 │  POST /api/v1/driver/location (Single)
                 │  POST /api/v1/driver/location/batch (Buffered)
                 ▼
┌─────────────────────────────────┐
│ Telemetry Ingestion Service     │
│                                 │
│  1. Validate Bearer JWT token   │
│  2. Update Bus coordinates      │
│  3. WRITE TO REDIS CACHE (<5ms) │──────► Instant public tracking lookups
│  4. ASYNC INSERT TO POSTGRES    │──────► Historical breadcrumbs & logs
│  5. EXECUTE PREDICTIVE ETA      │──────► Dynamic next-stop predictions
│  6. DISPATCH WEBSOCKET STOMP    │
└────────────────┬────────────────┘
                 │
                 ├──────────────────────────────┬──────────────────────────────┐
                 ▼                              ▼                              ▼
     `/topic/tracking/bus/{id}`      `/topic/tracking/route/{id}`    `/topic/tracking/fleet`
                 │                              │                              │
                 ▼                              ▼                              ▼
         Passenger Live Map             Route Corridor View            Admin Live Fleet Radar
```

---

## 3. Dynamic Predictive ETA Engine

The dynamic ETA prediction engine utilizes the **Haversine spherical geometry formula** combined with speed weighting and dynamic dwell factors:

1. **Distance Calculation**:
   $$\text{Haversine}(lat_1, lon_1, lat_2, lon_2) \to \text{Distance in Kilometers}$$
2. **Speed-Weighted Travel Time**:
   $$\text{Travel Time} = \frac{\text{Remaining Distance}}{\max(\text{Current Speed}, \text{Average Route Speed})}$$
3. **Dynamic Dwell Time**:
   $$\text{Total ETA} = \text{Travel Time} + (\text{Intermediate Stops Count} \times 45\text{ seconds})$$
4. **Schedule Delay Calculation**:
   $$\text{Delay} = \text{Projected Arrival Time} - \text{Scheduled Timetable Arrival Time}$$

All computed stop ETAs are cached in Redis under `smarttransit:eta:stop:{stopId}` with sub-second TTL and broadcasted via WebSocket STOMP topic `/topic/eta/stop/{stopId}`.

---

## 4. Security Architecture

```
Incoming Request
       │
       ▼
CorsFilter (Strict whitelist matching)
       │
       ▼
JwtAuthenticationFilter
 ├── Extract Authorization header (Bearer <token>)
 ├── Validate HMAC-SHA256 signature with 64-char secret
 ├── Verify token expiration & claims
 └── Set UsernamePasswordAuthenticationToken in SecurityContextHolder
       │
       ▼
AuthorizationFilter (Role-Based Access Control)
 ├── /api/v1/auth/**            → permitAll()
 ├── /api/v1/tracking/**        → permitAll() (Public Passenger Discovery)
 ├── /api/v1/routes/**          → permitAll()
 ├── /api/v1/stops/**           → permitAll()
 ├── /api/v1/eta/**             → permitAll()
 ├── /api/v1/driver/**          → hasRole('DRIVER')
 ├── /api/v1/passenger/**       → hasRole('PASSENGER')
 └── /api/v1/admin/**           → hasAnyRole('ADMIN', 'DISPATCHER')
       │
       ▼
Controller Layer (Validated Request DTOs)
```

---

## 5. Offline Mobile Synchronization (Driver App)

```
[Driver Phone In Transit]
       │
       ├── Cellular Signal Active? ──► YES ──► POST /api/v1/driver/location ──► 200 OK
       │
       └── NO (Tunnel / Rural Area)
             │
             ▼
       ┌────────────────────────┐
       │ Room SQLite Database   │
       │ (GpsLocationDao)       │
       │ • Lat, Lon, Speed, Brg │
       │ • Timestamp, Synced=0  │
       └───────────┬────────────┘
                   │
                   ▼ (Network connectivity restored)
       ┌────────────────────────┐
       │ NetworkChangeReceiver  │
       │ Triggered via OS Broadcast
       └───────────┬────────────┘
                   │
                   ▼
       POST /api/v1/driver/location/batch
       (Transmits queued records in chronological sequence)
                   │
                   ▼
       UPDATE Room DB SET isSynced = 1
```
