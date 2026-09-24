# SmartTransit — Comprehensive REST API & WebSocket Reference

The SmartTransit API provides high-throughput real-time fleet telemetry, predictive ETAs, scheduled trip management, incident dispatch, and passenger services.

- **Base URL**: `http://localhost:8080/api/v1` (or via Gateway: `http://localhost/api/v1`)
- **Interactive Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **OpenAPI 3.0 JSON Spec**: `http://localhost:8080/v3/api-docs`
- **WebSocket STOMP Broker**: `ws://localhost:8080/ws/tracking`

---

## 1. Authentication & Session Security

All protected endpoints require an `Authorization: Bearer <jwt_access_token>` header.

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Authenticate with email & password, returns JWT tokens | Public |
| `POST` | `/api/v1/auth/register` | Register new passenger account | Public |
| `POST` | `/api/v1/auth/refresh` | Exchange refresh token for new access token | Public |
| `GET` | `/api/v1/auth/me` | Fetch currently authenticated user identity & roles | Authenticated |
| `POST` | `/api/v1/auth/logout` | Invalidate active user session | Authenticated |

---

## 2. Bus Fleet Operations

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/buses/active` | Fetch all active buses in fleet | Public / Passenger |
| `GET` | `/api/v1/buses/{id}` | Fetch specific bus specifications & status | Public / Passenger |
| `GET` | `/api/v1/admin/buses` | Search, filter, and paginate complete bus fleet | `ADMIN`, `DISPATCHER` |
| `POST` | `/api/v1/admin/buses` | Register new bus in fleet | `ADMIN` |
| `GET` | `/api/v1/admin/buses/{id}` | Detailed bus record with maintenance logs | `ADMIN`, `DISPATCHER` |
| `PUT` | `/api/v1/admin/buses/{id}` | Update bus details | `ADMIN` |
| `PATCH` | `/api/v1/admin/buses/{id}/status` | Update fleet operational status (`ACTIVE`, `MAINTENANCE`, `OUT_OF_SERVICE`) | `ADMIN`, `DISPATCHER` |
| `DELETE` | `/api/v1/admin/buses/{id}` | Soft-delete bus from active fleet | `ADMIN` |

---

## 3. Driver Management & Mobile App Endpoints

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/driver/profile` | Fetch authenticated driver's profile & assigned bus | `DRIVER` |
| `PATCH` | `/api/v1/driver/status` | Update driver shift status (`AVAILABLE`, `ON_TRIP`, `ON_BREAK`, `OFF_DUTY`) | `DRIVER` |
| `POST` | `/api/v1/driver/device-token` | Register FCM push notification device token | `DRIVER` |
| `GET` | `/api/v1/driver/trips/active-or-next` | Fetch driver's current or upcoming assigned trip | `DRIVER` |
| `GET` | `/api/v1/driver/trips/my-trips` | Fetch driver's assigned trip history | `DRIVER` |
| `POST` | `/api/v1/driver/trips/{id}/start` | Commence trip execution (updates trip & bus status) | `DRIVER` |
| `POST` | `/api/v1/driver/trips/{id}/pause` | Pause trip with pause reason | `DRIVER` |
| `POST` | `/api/v1/driver/trips/{id}/resume` | Resume paused trip | `DRIVER` |
| `POST` | `/api/v1/driver/trips/{id}/complete` | Mark trip completed with final distance & stats | `DRIVER` |
| `POST` | `/api/v1/driver/alerts/emergency` | Broadcast emergency SOS incident (Accident, Breakdown, etc.) | `DRIVER` |
| `GET` | `/api/v1/driver/alerts/my-alerts` | View alerts filed by authenticated driver | `DRIVER` |
| `GET` | `/api/v1/admin/drivers` | Paginate and search driver roster | `ADMIN`, `DISPATCHER` |
| `POST` | `/api/v1/admin/drivers` | Onboard new commercial driver | `ADMIN` |
| `POST` | `/api/v1/admin/drivers/{id}/assign-bus` | Assign bus to driver | `ADMIN` |

---

## 4. Routes & Stops Corridors

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/routes/active` | Fetch all operating route corridors | Public |
| `GET` | `/api/v1/routes/{id}` | Fetch route header & distance metrics | Public |
| `GET` | `/api/v1/routes/{id}/details` | Fetch complete route with ordered stops | Public |
| `GET` | `/api/v1/stops/nearby` | Find stops near latitude & longitude within radius km | Public |
| `GET` | `/api/v1/stops/{id}` | Fetch specific stop amenities and coordinates | Public |
| `POST` | `/api/v1/admin/routes` | Create new transit route corridor | `ADMIN` |
| `PUT` | `/api/v1/admin/routes/{id}` | Update route details | `ADMIN` |
| `POST` | `/api/v1/admin/stops` | Create transit stop with GPS coordinates | `ADMIN` |
| `PUT` | `/api/v1/admin/stops/{id}` | Update stop amenities and location | `ADMIN` |

---

## 5. Live Telemetry & GPS Stream Ingestion

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/driver/location` | Stream single live GPS point | `DRIVER` |
| `POST` | `/api/v1/driver/location/batch` | Flush buffered offline GPS points (SQLite sync) | `DRIVER` |
| `GET` | `/api/v1/tracking/bus/{id}` | Get real-time bus location from Redis cache | Public |
| `GET` | `/api/v1/tracking/route/{id}` | Get all live buses operating on route corridor | Public |
| `GET` | `/api/v1/tracking/trip/{id}` | Get live position of active trip | Public |
| `GET` | `/api/v1/tracking/bus/{id}/history` | Historical GPS breadcrumb trajectory | Authenticated |
| `GET` | `/api/v1/admin/tracking/fleet` | Live fleet operational telemetry snapshot | `ADMIN`, `DISPATCHER` |

---

## 6. ETA Calculation & Predictions Engine

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/eta/stop/{stopId}` | Predicted arrival times for all buses approaching stop | Public |
| `GET` | `/api/v1/eta/trip/{tripId}` | Real-time ETA for next upcoming stops on active trip | Public |
| `GET` | `/api/v1/eta/bus/{busId}` | Next stop arrival time for specific bus | Public |
| `GET` | `/api/v1/eta/route/{routeId}` | Comprehensive ETAs across route corridor | Public |

---

## 7. Emergency Incidents & Fleet Maintenance

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/alerts/active` | Live un-resolved emergency incidents | `ADMIN`, `DISPATCHER` |
| `POST` | `/api/v1/admin/alerts/{id}/resolve` | Resolve emergency alert with action notes | `ADMIN`, `DISPATCHER` |
| `GET` | `/api/v1/admin/maintenance` | Maintenance work orders list | `ADMIN` |
| `POST` | `/api/v1/admin/maintenance` | Create maintenance ticket (sets bus to `MAINTENANCE`) | `ADMIN` |
| `POST` | `/api/v1/admin/maintenance/{id}/complete` | Complete work order (restores bus to `ACTIVE`) | `ADMIN` |

---

## 8. Analytics, Reports & Audit Logging

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/analytics/overview` | Executive system dashboard KPIs | `ADMIN` |
| `GET` | `/api/v1/admin/analytics/fleet-utilization` | Fleet status and fuel type breakdown | `ADMIN` |
| `GET` | `/api/v1/admin/analytics/trip-performance` | On-time performance & completion rates | `ADMIN` |
| `GET` | `/api/v1/admin/analytics/driver-safety` | Workforce safety & rating metrics | `ADMIN` |
| `GET` | `/api/v1/admin/reports/export/fleet` | Download CSV report of fleet | `ADMIN` |
| `GET` | `/api/v1/admin/reports/export/trips` | Download CSV report of trip delays | `ADMIN` |
| `GET` | `/api/v1/admin/reports/export/safety` | Download CSV report of safety incidents | `ADMIN` |
| `GET` | `/api/v1/admin/audit-logs` | Filter and paginate security audit trails | `ADMIN` |
| `GET` | `/api/v1/admin/settings` | Read system configurations | `ADMIN` |
| `PUT` | `/api/v1/admin/settings/{key}` | Update system configuration | `ADMIN` |

---

## 9. WebSocket STOMP Messaging Topics

Connect to STOMP over WebSocket at:
`ws://localhost:8080/ws/tracking` (or `http://localhost:8080/ws/tracking` using SockJS).

| Destination Topic | Payload | Description |
| :--- | :--- | :--- |
| `/topic/tracking/bus/{busId}` | `BusLocationResponse` | Real-time coordinate & speed updates for specific bus |
| `/topic/tracking/route/{routeId}` | `BusLocationResponse` | Broadcasts bus telemetry on route corridor |
| `/topic/tracking/fleet` | `List<BusLocationResponse>` | Global fleet telemetry broadcast |
| `/topic/eta/stop/{stopId}` | `List<StopEtaResponse>` | Live countdown ETAs for passengers waiting at stop |
| `/topic/eta/trip/{tripId}` | `TripEtaResponse` | Dynamic ETA predictions for active trip |
| `/topic/alerts/emergency` | `EmergencyAlertResponse` | Real-time emergency SOS broadcast to dispatchers |
| `/topic/notifications/user/{userId}` | `NotificationResponse` | Point-to-point passenger push & system alerts |
