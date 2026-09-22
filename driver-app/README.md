# SmartTransit — Driver Android App

Android application for bus drivers to manage trips and stream GPS location.

## Tech Stack
- Java (Android)
- MVVM Architecture
- Retrofit 2 + OkHttp (REST API)
- Room Database (offline GPS queue)
- Google Fused Location Provider (GPS)
- WorkManager (background sync)
- Foreground Service (continuous GPS)
- Firebase Cloud Messaging (notifications)
- Material Design 3

## Key Features
- JWT-authenticated login
- Trip lifecycle (start/pause/resume/end)
- Continuous GPS tracking with smart intervals
- Offline GPS point queuing + auto-sync
- Emergency SOS button
- Issue reporting (breakdown, accident, traffic)
- Route map with stops and ETA

## Screens
- Splash → Login → Dashboard
- Trip Map → Trip Details → Next Stop
- Emergency → Notifications → History → Profile → Settings

## Setup
1. Open `driver-app/` in Android Studio
2. Sync Gradle
3. Set backend URL in `Constants.java`
4. Build and run on device/emulator (API 26+)

## GPS Strategy
| State | Interval | Battery Impact |
|---|---|---|
| Moving (speed > 5 km/h) | 3-5 seconds | Medium |
| Stationary | 10-15 seconds | Low |
| No trip active | GPS off | None |
| Offline | Store in Room, sync later | Low |
