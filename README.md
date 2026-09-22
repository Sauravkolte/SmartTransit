<p align="center">
  <h1 align="center">🚍 SmartTransit</h1>
  <p align="center">
    <strong>Real-Time Smart Bus Tracking & Management System</strong>
  </p>
  <p align="center">
    A professional, production-grade public transportation platform with real-time GPS tracking,
    intelligent route planning, and comprehensive fleet management.
  </p>
</p>

---

## 📋 Overview

SmartTransit is a full-stack transportation management platform that enables:

- **Passengers** — Track buses in real time, search routes, find nearby stops, get ETA estimates, and plan journeys
- **Drivers** — Manage trips via an Android app with continuous GPS streaming and emergency reporting
- **Administrators** — Complete fleet management with live monitoring, analytics, and reporting

## 🏗️ Architecture

```
┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
│  Admin Web   │  │ Passenger Web│  │ Driver Android   │
│  (React)     │  │ (React)      │  │ (Java/MVVM)      │
└──────┬───────┘  └──────┬───────┘  └────────┬─────────┘
       │                 │                    │
       └─────────────────┼────────────────────┘
                         │ REST + WebSocket
                         ▼
              ┌─────────────────────┐
              │  Spring Boot API    │
              │  (Java 21+)        │
              └──────┬──────┬──────┘
                     │      │
              ┌──────▼──┐ ┌─▼──────┐
              │PostgreSQL│ │ Redis  │
              │  (Data)  │ │(Cache) │
              └─────────┘ └────────┘
```

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Backend** | Java 21+ · Spring Boot 3.3 · Spring Security · Spring WebSocket |
| **Database** | PostgreSQL 16 · Flyway Migrations |
| **Cache** | Redis 7 |
| **Frontend** | React 18 · Vite · Tailwind CSS · Leaflet Maps |
| **Driver App** | Android (Java) · MVVM · Retrofit · Room · Fused Location |
| **Auth** | JWT (Access + Refresh) · BCrypt |
| **Real-Time** | WebSocket (STOMP + SockJS) |
| **Docs** | SpringDoc OpenAPI (Swagger UI) |
| **Testing** | JUnit 5 · Mockito · Spring Boot Test |
| **DevOps** | Docker · Docker Compose · Nginx |

## 📁 Project Structure

```
SmartTransit/
├── backend/          # Spring Boot API server
├── frontend/         # React web app (Admin + Passenger)
├── driver-app/       # Android driver application
├── database/         # SQL schemas, seeds, ER diagrams
├── docker/           # Docker Compose, Nginx config
├── docs/             # Architecture & API documentation
├── postman/          # Postman API collection
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Java 21+ (JDK)
- Maven 3.9+
- Node.js 18+
- Docker & Docker Compose
- Android Studio (for driver app)

### 1. Clone & Start Infrastructure

```bash
git clone https://github.com/Sauravkolte/SmartTransit.git
cd SmartTransit

# Copy environment variables
cp docker/.env.example docker/.env

# Start PostgreSQL + Redis
cd docker
docker compose up -d
```

### 2. Start Backend

```bash
cd backend
mvn spring-boot:run
```

Backend runs at: `http://localhost:8080`
Swagger UI at: `http://localhost:8080/swagger-ui.html`

### 3. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

### 4. Access Services

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8080/api/v1 |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| pgAdmin | http://localhost:5050 |

## 👥 System Roles

| Role | Access |
|---|---|
| **Admin** | Full dashboard, fleet management, live tracking, reports, analytics |
| **Driver** | Android app, trip management, GPS tracking, emergency reporting |
| **Passenger** | Web/mobile, bus tracking, route search, journey planning, favorites |

## 🔒 Security

- JWT authentication with access/refresh tokens
- BCrypt password hashing (strength 12)
- Role-based authorization (RBAC)
- CORS, secure headers, rate limiting
- All secrets via environment variables
- SQL injection prevention through JPA/Hibernate

## 📊 Key Features

- 🗺️ **Real-time GPS tracking** with smooth map animations
- 📍 **Intelligent ETA calculation** (speed + stops + traffic factors)
- 🔍 **Journey planner** with walking + waiting + travel time
- 📡 **WebSocket live updates** — no page refresh needed
- 🚨 **Emergency management** — SOS, breakdown, accident alerts
- 📱 **Offline-capable** driver app with GPS queue sync
- 📈 **Analytics dashboard** with charts and exportable reports
- 🔔 **Push notifications** via Firebase Cloud Messaging

## 📐 Development Phases

| Phase | Description | Status |
|---|---|---|
| 1 | Project Architecture & Setup | ✅ |
| 2 | Database Schema & Migrations | ⬜ |
| 3 | Spring Boot Project Setup | ⬜ |
| 4 | Authentication & Authorization | ⬜ |
| 5 | User Management | ⬜ |
| 6 | Bus CRUD | ⬜ |
| 7 | Driver CRUD | ⬜ |
| 8 | Route CRUD | ⬜ |
| 9 | Stop CRUD | ⬜ |
| 10 | Trip Management | ⬜ |
| 11 | GPS Tracking | ⬜ |
| 12 | WebSocket Real-Time | ⬜ |
| 13 | ETA Engine | ⬜ |
| 14 | Admin Dashboard (React) | ⬜ |
| 15 | Passenger Web App | ⬜ |
| 16 | Android Driver App | ⬜ |
| 17 | Notifications | ⬜ |
| 18 | Emergency Management | ⬜ |
| 19 | Analytics & Reports | ⬜ |
| 20 | Redis Optimization | ⬜ |
| 21 | Testing | ⬜ |
| 22 | Docker Deployment | ⬜ |
| 23 | Security Hardening | ⬜ |
| 24 | Documentation | ⬜ |
| 25 | Final Deployment | ⬜ |

## 📄 License

This project is for educational and portfolio purposes.

## 👤 Author

**Saurav Kolte** — [GitHub](https://github.com/Sauravkolte)
