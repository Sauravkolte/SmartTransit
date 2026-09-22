# SmartTransit — Frontend

React 18 web application serving both Admin Dashboard and Passenger interfaces.

## Tech Stack
- React 18 + Vite
- Tailwind CSS + Headless UI
- React Router v6
- TanStack Query (React Query)
- Zustand (state management)
- Axios (HTTP client)
- @stomp/stompjs + sockjs-client (WebSocket)
- Leaflet + React-Leaflet (maps)
- Recharts (charts/analytics)
- React Hot Toast (notifications)

## Setup
```bash
cd frontend
npm install
npm run dev
```

Runs at: http://localhost:5173

## Route Structure

### Authentication
- `/login` — Login page
- `/register` — Passenger registration
- `/forgot-password` — Password recovery

### Admin (desktop-first)
- `/admin/dashboard` — KPI cards, charts, live map
- `/admin/live-map` — Full-screen bus monitoring
- `/admin/buses` — Bus management (CRUD)
- `/admin/drivers` — Driver management
- `/admin/routes` — Route management
- `/admin/stops` — Stop management
- `/admin/trips` — Trip management
- `/admin/maintenance` — Maintenance records
- `/admin/alerts` — Emergency alert center
- `/admin/reports` — Reports with export
- `/admin/settings` — System configuration

### Passenger (mobile-first)
- `/` — Home (search, nearby, favorites)
- `/map` — Live bus tracking map
- `/routes` — Route browser
- `/buses/:id` — Bus detail + tracking
- `/favorites` — Saved routes/stops
- `/profile` — User profile
