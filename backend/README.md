# SmartTransit — Backend

Spring Boot 3.3 REST API server.

## Tech Stack
- Java 21+ / Spring Boot 3.3
- Spring Security + JWT
- Spring Data JPA + PostgreSQL
- Spring WebSocket (STOMP)
- Redis (live state + caching)
- Flyway (database migrations)
- MapStruct (DTO mapping)
- SpringDoc OpenAPI (Swagger)
- Spring Boot Actuator

## Setup
```bash
# Ensure PostgreSQL and Redis are running (see docker/)
cd backend
mvn spring-boot:run
```

## API Documentation
After starting: http://localhost:8080/swagger-ui.html

## Module Structure
```
src/main/java/com/smarttransit/
├── config/          # Security, WebSocket, Redis, CORS, Swagger configs
├── security/        # JWT provider, filters, user details service
├── auth/            # Login, register, password reset
├── user/            # User entity, roles
├── bus/             # Bus CRUD, status management
├── driver/          # Driver CRUD, assignments
├── route/           # Route CRUD, route-stop ordering
├── stop/            # Stop CRUD, geolocation
├── trip/            # Trip lifecycle management
├── tracking/        # GPS location ingestion, broadcasting
├── eta/             # ETA calculation engine
├── emergency/       # SOS, alerts, incident management
├── maintenance/     # Bus maintenance records
├── notification/    # Push notifications (FCM)
├── passenger/       # Favorites, feedback, journey planning
├── admin/           # Dashboard stats, settings
├── analytics/       # Reports, metrics
├── audit/           # Action logging (AOP)
├── websocket/       # WebSocket event handling
├── common/          # Shared DTOs, enums, response wrappers
├── exception/       # Global exception handler
└── util/            # GeoUtils, DateTimeUtils, Constants
```
