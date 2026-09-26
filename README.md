# 🚍 SmartTransit

<p align="center">
  <strong>Enterprise Real-Time Smart Bus Tracking & Municipal Fleet Operations Platform</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-orange.svg" alt="Java 21" />
  <img src="https://img.shields.io/badge/Spring%20Boot-3.3.4-brightgreen.svg" alt="Spring Boot 3.3.4" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-blue.svg" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Redis-7-red.svg" alt="Redis 7" />
  <img src="https://img.shields.io/badge/React-18-blue.svg" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF.svg" alt="Vite 5" />
  <img src="https://img.shields.io/badge/TailwindCSS-3-38B2AC.svg" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Leaflet-GIS-brightgreen.svg" alt="Leaflet GIS" />
  <img src="https://img.shields.io/badge/Android-SDK%2034-green.svg" alt="Android SDK 34" />
  <img src="https://img.shields.io/badge/Tests-46%2F46%20Passed-success.svg" alt="Tests" />
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License" />
</p>

---

## 📋 System Overview

**SmartTransit** is an enterprise-grade transit management and real-time fleet operations system designed to eliminate commuter wait times and modernize municipal bus transit. Engineered around high-throughput telemetry ingestion, predictive arrival calculations, and role-tailored web/mobile interfaces:

1. **Sub-Second Telemetry Streaming**: High-frequency driver GPS coordinates stream into **Spring Boot** and are cached in **Redis** in under 5ms, broadcasting live over **WebSocket STOMP** to commuter and dispatcher maps.
2. **Chalo-Style Commuter Experience**: Minimalist, distraction-free passenger map interface with live vehicle tracking, approaching stop ETA badges, and dynamic vertical route timelines.
3. **Resilient Driver Cockpit**: Browser-based device GPS broadcasting (`watchPosition`) paired with an offline-capable native Android application (Room SQLite + WorkManager batch sync).
4. **Operations Command Center**: Comprehensive dispatcher and administrative portal with live fleet KPIs, interactive map-based route sequencing, driver roster management, and emergency SOS dispatch.

---

## 🏛️ System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                CLIENT ECOSYSTEM                                 │
├───────────────────────┬─────────────────────────┬───────────────────────────────┤
│ Admin Operations Web  │ Passenger Transit Web   │ Native Android Driver App     │
│ (React 18 + Tailwind) │ (Mobile & Desktop Web)  │ (Java / MVVM / Room SQLite)   │
│ Live Map & Dispatch   │ Chalo-Style Map & ETAs  │ Background GPS & Offline Sync │
└───────────┬───────────┴────────────┬────────────┴───────────────┬───────────────┘
            │                        │                            │
            │ REST + WebSocket STOMP │ REST + WebSocket STOMP     │ REST (Single & Batch)
            │                        │                            │
┌───────────▼────────────────────────▼────────────────────────────▼───────────────┐
│                    NGINX ENTERPRISE REVERSE PROXY GATEWAY                       │
│        (SSL/TLS Termination · Gzip Compression · WebSocket Connection Upgrade)  │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────────┐
│                   SPRING BOOT 3.3.4 BACKEND PLATFORM (8080)                     │
│                                                                                 │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │                Security & Role-Based Access Control (RBAC)                │  │
│  │     JWT Token Authentication · Security Filter Chain · Method Security    │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
│                                                                                 │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌──────────────────────┐  │
│  │ Authentication│ │ Fleet & Buses │ │ Routes & Stops│ │ Telemetry & Tracking │  │
│  └───────────────┘ └───────────────┘ └───────────────┘ └──────────────────────┘  │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌──────────────────────┐  │
│  │ Drivers & Duty│ │ Trip Schedule │ │ Predictive ETA│ │ Maintenance & SOS    │  │
│  └───────────────┘ └───────────────┘ └───────────────┘ └──────────────────────┘  │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌──────────────────────┐  │
│  │ Notifications │ │ Push & SMS    │ │ Analytics & BI│ │ Audit & System Config│  │
│  └───────────────┘ └───────────────┘ └───────────────┘ └──────────────────────┘  │
│                                                                                 │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │           WebSocket STOMP Broker (/ws/tracking) · Task Executors          │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
└───────────────────────────┬─────────────────────────────────┬───────────────────┘
                            │                                 │
                 ┌──────────▼──────────┐           ┌──────────▼──────────┐
                 │    PostgreSQL 16    │           │       Redis 7       │
                 │   Persistent DB     │           │  In-Memory Storage  │
                 ├─────────────────────┤           ├─────────────────────┤
                 │ • Users & RBAC      │           │ • Real-time Bus GPS │
                 │ • Routes & Stops    │           │ • Active Trip ETAs  │
                 │ • Trips & Schedules │           │ • Rate Limiting     │
                 │ • Trajectory Logs   │           │ • Pub/Sub Channels  │
                 │ • Audit Trails      │           │ • Token Revocation  │
                 └─────────────────────┘           └─────────────────────┘
```

---

## 🛠️ Technology Matrix

| Layer | Component | Technologies & Frameworks |
| :--- | :--- | :--- |
| **Backend** | API Engine | Java 21, Spring Boot 3.3.4, Spring Data JPA, Spring Security, Spring WebSocket |
| **Database** | Relational Database | PostgreSQL 16 Alpine, Flyway Database Migrations (12 migrations) |
| **Caching** | In-Memory Telemetry | Redis 7 Alpine, JSR-310 Jackson Serialization, LRU Memory Eviction |
| **Web Frontend** | Portals & UI | React 18, Vite 5, Tailwind CSS, Leaflet GIS, Lucide Icons, Zustand |
| **Mobile App** | Driver Application | Android SDK (minSdk 26, targetSdk 34), Java, MVVM, Retrofit 2, Room DB |
| **Real-Time** | Message Broker | STOMP protocol over WebSocket, SockJS fallback |
| **DevOps** | Containerization | Docker Engine, Multi-Stage Dockerfiles, Docker Compose, Nginx Gateway |
| **Testing** | Regression Suite | JUnit 5, Mockito, Spring MockMvc (46/46 Integration Tests Passed) |

---

## 🔑 Demonstration Accounts

The database comes pre-seeded with clean demo credentials for each operational role:

| Portal / Role | Email | Password | Responsibilities & Capabilities |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@smarttransit.com` | `Admin@123` | Full fleet command, route builder, driver roster, telemetry analytics |
| **Commercial Driver** | `driver@smarttransit.com` | `Driver@123` | Real-time GPS broadcasting cockpit, trip selector, emergency SOS |
| **Commuter Passenger** | `passenger@smarttransit.com` | `Passenger@123` | Chalo-style live bus map, approaching stop ETAs, route schedules |

> [!NOTE]
> All personal accounts, developer emails, and temporary test profiles have been purged. The database strictly uses standardized enterprise credentials.

---

## 💻 Prerequisites

Ensure you have the following installed on your machine before running:

- **Git**: [Download Git](https://git-scm.com/)
- **Docker Desktop**: [Download Docker](https://www.docker.com/products/docker-desktop/) *(running)*
- **Java 21 JDK**: [Eclipse Temurin 21](https://adoptium.net/temurin/releases/?version=21) or OpenJDK 21
- **Apache Maven 3.9+**: [Download Maven](https://maven.apache.org/download.cgi)
- **Node.js 18+ & npm 9+**: [Download Node.js](https://nodejs.org/)

Verify your environment by running:
```bash
java -version
mvn -version
node -v
npm -v
docker --version
```

---

## 🚀 Quick Start Guide (Step-by-Step)

Follow these simple steps to run SmartTransit locally on Windows, macOS, or Linux.

### Step 1: Clone the Repository

```bash
git clone https://github.com/Sauravkolte/SmartTransit.git
cd SmartTransit
```

---

### Step 2: Start PostgreSQL & Redis via Docker

The development configuration uses PostgreSQL on port **`5433`** (to avoid conflicts with default PostgreSQL services running on port 5432):

```bash
# Start PostgreSQL 16 container on port 5433
docker run -d --name smarttransit-postgres -p 5433:5432 \
  -e POSTGRES_DB=smarttransit \
  -e POSTGRES_USER=smarttransit \
  -e POSTGRES_PASSWORD=smarttransit_dev_2024 \
  postgres:16-alpine

# Start Redis 7 container on port 6379
docker run -d --name smarttransit-redis -p 6379:6379 \
  redis:7-alpine
```

*(If you already have Docker Compose installed, you can simply run `docker compose up -d postgres redis` from the root directory).*

---

### Step 3: Run the Spring Boot Backend

> [!IMPORTANT]
> **Always navigate to the `backend/` directory before running Maven commands.** Maven requires `pom.xml` located in `backend/`.

```bash
# Navigate to backend directory
cd backend

# Build and start the Spring Boot server
mvn spring-boot:run
```

- **API Base URL**: `http://localhost:8080/api/v1`
- **Interactive Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **Health Endpoint**: `http://localhost:8080/actuator/health`

Flyway will automatically execute all 12 SQL migrations on startup, preparing tables, spatial indexes, and default routes.

---

### Step 4: Run the React Frontend

Open a new terminal window, navigate to the `frontend/` directory, and start the Vite dev server:

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies (only required on first setup)
npm install

# Start development server
npm run dev
```

The frontend will start at:
👉 **`http://localhost:5173`**

---

### Option 2: Full-Stack Docker Compose (1 Command)

To build and spin up the complete containerized stack (Postgres + Redis + Backend + Frontend + Nginx Gateway) in a single command:

```bash
docker compose up -d --build
```

- **Web Application**: `http://localhost`
- **pgAdmin 4**: `http://localhost:5050` *(User: `admin@smarttransit.com`, Password: `admin123`)*

---

## 🌟 Key Application Features

### 1. 🗺️ Passenger Portal (Chalo-Style Experience)
- **Minimalist Map Canvas**: Clean Leaflet map rendering Aurangabad transit corridors.
- **Uncluttered Bus Stops**: Stops rendered as crisp white circular pins (`⚪`), eliminating confusing stop number badges.
- **Circular Bus Markers**: Live vehicles displayed as clean circular blue icons (`🔵`) with real-time heading orientation.
- **Approaching ETA Callout**: Live hovering badge (`📶 3 Min`) over the next stop in the bus trajectory.
- **Single-Bus Isolation**: Clicking any bus highlights only that bus's route path and opens a vertical stop timeline showing scheduled `Next Buses` arrival times.

### 2. 🎛️ Driver Cockpit (`/driver`)
- **Real-Time Device GPS**: Seamlessly leverages browser `navigator.geolocation.watchPosition` for real device coordinates.
- **Live Speedometer**: Dynamic speed tracking (km/h) with automatic stationary detection.
- **Auto Route Linking**: Selecting an assigned bus automatically loads its route sequence and updates the transit corridor.
- **One-Touch SOS**: Instant emergency alert dispatching location and bus ID to the operations room.

### 3. 📊 Admin Command Center (`/admin/dashboard`)
- **Fleet Analytics Overview**: Real-time KPI counters: Active Buses, Today's Passenger Volume, On-Time Dispatch Rate, Maintenance Alerts.
- **Interactive Route Builder**: Click-to-sequence bus stops directly on the interactive map with automatic distance and polyline pathing.
- **Driver & Bus Roster**: Comprehensive management of vehicles, drivers, shifts, and inspection records.

---

## 🔧 Environment Configuration

The backend profile defaults to `dev` in `application-dev.yml`. You can override parameters via environment variables:

| Variable | Dev Default | Description |
| :--- | :--- | :--- |
| `DB_HOST` | `localhost` | PostgreSQL host address |
| `DB_PORT` | `5433` | PostgreSQL host port (5433 in dev, 5432 in prod) |
| `DB_NAME` | `smarttransit` | PostgreSQL database name |
| `DB_USERNAME` | `smarttransit` | PostgreSQL database user |
| `DB_PASSWORD` | `smarttransit_dev_2024` | PostgreSQL database password |
| `REDIS_HOST` | `localhost` | Redis host address |
| `REDIS_PORT` | `6379` | Redis port |
| `JWT_SECRET` | *(64-char pre-shared key)* | Secret key for signing HMAC-SHA256 JWT tokens |
| `CORS_ALLOWED_ORIGINS` | `*` | Allowed CORS origins for web and mobile clients |

---

## 🧪 Testing & Verification

Run the full automated integration test suite:

```bash
cd backend
mvn test
```

```text
[INFO] Results:
[INFO] Tests run: 46, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

---

## ❓ Troubleshooting

### 1. `No plugin found for prefix 'spring-boot'`
- **Cause**: You ran `mvn spring-boot:run` in the project root directory instead of inside `backend/`.
- **Fix**: Run `cd backend` first, then run `mvn spring-boot:run`.

### 2. `Connection to localhost:5433 refused`
- **Cause**: The PostgreSQL Docker container is not running or mapped to port 5433.
- **Fix**: Check running containers with `docker ps`. If stopped, start it:
  ```bash
  docker start smarttransit-postgres
  ```
  Or recreate it with `-p 5433:5432`.

### 3. `Port 5173 or 8080 already in use`
- **Fix**: Terminate the previous process or specify a different port:
  ```powershell
  # Windows: Find PID using port 8080
  netstat -ano | findstr :8080
  taskkill /PID <PID> /F
  ```

---

## 📄 License

This project is licensed under the **MIT License**.
