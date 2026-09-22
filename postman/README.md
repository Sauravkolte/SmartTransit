# SmartTransit — Postman Collection

API testing collection for SmartTransit backend.

## Setup

1. Import `SmartTransit.postman_collection.json` into Postman
2. Import `SmartTransit.postman_environment.json`
3. Set the environment variables:
   - `baseUrl`: `http://localhost:8080/api/v1`
   - `adminToken`: (auto-set after login)
   - `driverToken`: (auto-set after login)
   - `passengerToken`: (auto-set after login)

## Collection Structure

```
SmartTransit/
├── Auth/
│   ├── Login (Admin)
│   ├── Login (Driver)
│   ├── Login (Passenger)
│   ├── Register
│   ├── Refresh Token
│   └── Logout
├── Buses/
├── Drivers/
├── Routes/
├── Stops/
├── Trips/
├── Tracking/
├── Passenger/
├── Maintenance/
├── Emergency/
├── Notifications/
├── Reports/
├── Analytics/
└── Settings/
```

Collection will be created in Phase 24 (Documentation).
