<p align="center">
  <h1 align="center">🚍 SmartTransit</h1>
  <p align="center">
    <strong>Enterprise Real-Time Smart Bus Tracking & Fleet Operations Platform</strong>
  </p>
  <p align="center">
    A production-grade, distributed public transportation platform featuring real-time GPS telemetry, predictive ETAs, intelligent dispatch, native Android driver mobile app, and interactive passenger tracking.
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-orange.svg" alt="Java 21" />
  <img src="https://img.shields.io/badge/Spring%20Boot-3.3.4-brightgreen.svg" alt="Spring Boot 3.3.4" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-blue.svg" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Redis-7-red.svg" alt="Redis 7" />
  <img src="https://img.shields.io/badge/React-18-blue.svg" alt="React 18" />
  <img src="https://img.shields.io/badge/Android-SDK%2034-green.svg" alt="Android SDK 34" />
  <img src="https://img.shields.io/badge/Tests-46%2F46%20Passed-success.svg" alt="Tests" />
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License" />
</p>

---

## 📋 System Overview

**SmartTransit** is an enterprise-scale transit management system designed to eliminate commuter wait times and streamline municipal bus fleet operations. Unlike basic CRUD demonstrations, SmartTransit is engineered around a **high-throughput, dual-tier telemetry streaming pipeline**:

1. **Sub-Millisecond Live Tracking**: Driver smartphone GPS pings stream directly into **Spring Boot** and are cached in **Redis** in under 5ms, broadcasting in real time via **WebSocket STOMP** to interactive passenger and admin map canvases.
2. **Asynchronous Historical Auditing**: Telemetry coordinates are persisted into **PostgreSQL 16** via batch inserts for route traversal history, replay analysis, and on-time performance (OTP) metrics.
3. **Resilient Offline Driver Sync**: The native Android driver application caches GPS coordinates in an encrypted local **Room SQLite** database when driving through cellular dead zones, automatically syncing batch telemetry to the cloud upon reconnection.

---

## 🏛️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                CLIENT ECOSYSTEM                                 │
├───────────────────────┬─────────────────────────┬───────────────────────────────┤
│ Admin Operations Web  │ Passenger Transit Web   │ Native Android Driver App     │
│ (React 18 + Tailwind) │ (Mobile & Desktop Web)  │ (Java / MVVM / Room SQLite)   │
│ Live Map & Dispatch   │ ETAs, Discovery & Search│ Background GPS & Offline Sync │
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
| **Database** | Primary Relational | PostgreSQL 16 Alpine, Flyway Database Migrations (12 migrations) |
| **Caching** | Real-Time In-Memory | Redis 7 Alpine, JSR-310 Jackson Serialization, LRU Memory Eviction |
| **Web Frontend** | Portals & UI | React 18, Vite, TypeScript, Tailwind CSS, Leaflet GIS, Lucide Icons, Zustand |
| **Mobile App** | Driver Application | Android SDK (minSdk 26, targetSdk 34), Java, MVVM, Retrofit 2, Room DB, FCM |
| **Real-Time** | Message Broker | STOMP protocol over WebSocket, SockJS fallback |
| **Push & SMS** | Notifications | Firebase Cloud Messaging (FCM HTTP v1), Twilio SMS Provider |
| **DevOps** | Containerization | Docker Engine, Multi-Stage Dockerfiles, Docker Compose, Nginx Gateway |
| **CI/CD** | Automated Pipeline | GitHub Actions (JDK 21, Postgres 16, Redis 7 services, Maven & Vite build) |
| **Testing** | Regression Suite | JUnit 5, Mockito, Spring MockMvc, 46/46 Integration Tests (100% Pass) |

---

## 🔑 Pre-Seeded Demonstration Credentials

The platform is seeded with realistic transit operational data:

| Portal / Role | Email | Password | Responsibilities & Capabilities |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@smarttransit.com` | `Admin@123` | Full fleet configuration, driver roster, routes, analytics & audit logs |
| **Operations Dispatcher** | `dispatcher@smarttransit.com` | `Dispatcher@123` | Real-time map monitoring, schedule dispatch, emergency SOS resolution |
| **Commercial Driver** | `driver@smarttransit.com` | `Driver@123` | Native mobile driver login, GPS tracking service, scheduled trip cockpit |
| **Commuter Passenger** | `passenger@smarttransit.com` | `Passenger@123` | Route discovery, nearest stop locator, live arrival countdown, ratings |

---

## 🚀 Quick Start Guide

### Option 1: Turn-Key Docker Compose (Recommended)

To build and spin up the complete containerized stack in a single command:

```bash
# 1. Clone repository
git clone https://github.com/Sauravkolte/SmartTransit.git
cd SmartTransit

# 2. Spin up all containerized services
docker compose up -d --build
```

Access the applications:
- **Web Applications (Admin & Passenger)**: [http://localhost](http://localhost)
- **Spring Boot REST API**: [http://localhost:8080/api/v1](http://localhost:8080/api/v1)
- **Interactive Swagger Documentation**: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **Database Management (pgAdmin)**: [http://localhost:5050](http://localhost:5050) (User: `admin@smarttransit.com`, Password: `admin123`)

---

### Option 2: Local Development Setup

#### 1. Start Infrastructure Dependencies
```bash
cd docker
docker compose up -d postgres redis
```

#### 2. Run Spring Boot Backend
```bash
cd backend
mvn spring-boot:run
```

#### 3. Run React Frontend
```bash
cd frontend
npm install
npm run dev
```

#### 4. Run Android Driver Application
Open the `driver-app/` directory in **Android Studio Hedgehog or newer**, sync Gradle, and run on an Android 8.0+ emulator or physical device.

---

## 📂 Project Organization

```text
SmartTransit/
├── .github/workflows/          # GitHub Actions automated CI/CD pipeline
│   └── ci.yml
├── backend/                    # Spring Boot 3.3.4 enterprise application
│   ├── src/main/java/          # Controllers, services, JPA entities, DTOs, security
│   ├── src/main/resources/     # Configuration profiles & 12 Flyway SQL migrations
│   ├── src/test/java/          # Comprehensive 46 integration & unit tests
│   ├── Dockerfile              # Multi-stage production container build (Temurin JRE 21)
│   └── pom.xml
├── frontend/                   # React 18 + Vite web portal
│   ├── src/                    # Admin & Passenger pages, Zustand stores, Leaflet maps
│   ├── Dockerfile              # Production Node build -> Nginx Alpine runtime
│   └── nginx.conf              # SPA routing fallback configuration
├── driver-app/                 # Native Android Java mobile app
│   ├── app/src/main/java/      # MVVM architecture, Retrofit 2, Room DB, Fused GPS
│   └── build.gradle
├── docker/                     # Orchestration & gateway configurations
│   ├── nginx/                  # Production Nginx reverse proxy configuration
│   ├── docker-compose.yml      # Docker compose configuration
│   └── .env.example
├── docs/                       # Comprehensive documentation
│   ├── ARCHITECTURE.md         # Detailed architectural design & data flow
│   ├── DEPLOYMENT.md           # Production deployment & SSL certificate guide
│   └── API_DOCUMENTATION.md    # Complete REST & WebSocket API specification
├── docker-compose.yml          # Root unified multi-container orchestration
└── README.md                   # System master overview
```

---

## 🧪 Testing & Verification Suite

SmartTransit features a regression test suite with **100% test pass rate**:

```bash
cd backend
mvn test
```

```text
Results:
[INFO] Tests run: 46, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

Key test suites:
- `DriverMobileIntegrationTest`: Full driver mobile lifecycle, batch GPS ingestion, SOS panic broadcast, and 10-thread concurrent fleet simulation.
- `RealTimeTrackingIntegrationTest`: Redis coordinate caching and public tracking lookups.
- `EtaCalculationIntegrationTest`: Haversine speed-weighted dynamic ETA prediction engine.
- `PushNotificationIntegrationTest`: FCM & Twilio SMS delivery providers.
- `AnalyticsAndReportingIntegrationTest`: Aggregation metrics and CSV export generators.
- `FleetMaintenanceAndAlertIntegrationTest`: Maintenance work orders and emergency dispatch.

---

## 📄 License & Attribution

This project is licensed under the **MIT License**. Engineered as an enterprise transportation platform.
