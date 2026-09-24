import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/useAuthStore';
import ProtectedRoute from './components/common/ProtectedRoute';

// Layouts
import AdminLayout from './components/layout/AdminLayout';
import PassengerLayout from './components/layout/PassengerLayout';
import PublicLayout from './components/layout/PublicLayout';

// Pages
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminPlaceholderPage from './pages/admin/AdminPlaceholderPage';
import PassengerHomePage from './pages/passenger/PassengerHomePage';
import PassengerPlaceholderPage from './pages/passenger/PassengerPlaceholderPage';
import NotFoundPage from './pages/NotFoundPage';

export const App = () => {
  const { initializeAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public authentication routes */}
        <Route element={<PublicLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Admin Portal (Protected) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ROLE_ADMIN', 'ROLE_SUPER_ADMIN']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route
            path="live-map"
            element={
              <AdminPlaceholderPage
                title="Live Fleet Map"
                description="Interactive GIS monitoring of all active buses streaming telemetry"
                moduleName="Fleet Tracking Map"
              />
            }
          />
          <Route
            path="buses"
            element={
              <AdminPlaceholderPage
                title="Bus Fleet Management"
                description="Manage vehicle specifications, statuses, capacity, and assignments"
                moduleName="Bus Fleet"
              />
            }
          />
          <Route
            path="drivers"
            element={
              <AdminPlaceholderPage
                title="Driver Management"
                description="Driver rosters, licenses, shift statuses, and assignments"
                moduleName="Driver Management"
              />
            }
          />
          <Route
            path="routes"
            element={
              <AdminPlaceholderPage
                title="Route Management"
                description="Define transit lines, origin/destination coordinates, and stop sequences"
                moduleName="Route Planner"
              />
            }
          />
          <Route
            path="stops"
            element={
              <AdminPlaceholderPage
                title="Stop Management"
                description="Configure bus stops, geofences, shelters, and transfer hubs"
                moduleName="Bus Stops"
              />
            }
          />
          <Route
            path="trips"
            element={
              <AdminPlaceholderPage
                title="Trip Scheduling"
                description="Timetables, schedule conflict checking, and live trip status management"
                moduleName="Trip Dispatcher"
              />
            }
          />
          <Route
            path="maintenance"
            element={
              <AdminPlaceholderPage
                title="Fleet Maintenance"
                description="Service intervals, odometer logs, mechanic work orders, and costs"
                moduleName="Maintenance"
              />
            }
          />
          <Route
            path="alerts"
            element={
              <AdminPlaceholderPage
                title="Emergency Center"
                description="Live driver SOS panic button feeds, accident logs, and resolution"
                moduleName="Emergency Incident Dispatch"
              />
            }
          />
          <Route
            path="reports"
            element={
              <AdminPlaceholderPage
                title="Analytics & Reports"
                description="Fleet utilization, on-time performance charts, and CSV report export"
                moduleName="Reporting Engine"
              />
            }
          />
          <Route
            path="settings"
            element={
              <AdminPlaceholderPage
                title="Settings & Audits"
                description="Platform configuration parameters and immutable administrative audit logs"
                moduleName="System Settings & Audit Log"
              />
            }
          />
        </Route>

        {/* Passenger Portal (Public & Authenticated) */}
        <Route element={<PassengerLayout />}>
          <Route path="/" element={<PassengerHomePage />} />
          <Route
            path="/map"
            element={
              <PassengerPlaceholderPage
                title="Live Map Tracking"
                description="Real-time map showing live buses, stops, and dynamic arrival times"
              />
            }
          />
          <Route
            path="/routes"
            element={
              <PassengerPlaceholderPage
                title="Route Directory"
                description="Search bus schedules, stop listings, and route fares"
              />
            }
          />
          <Route
            path="/favorites"
            element={
              <ProtectedRoute allowedRoles={['ROLE_PASSENGER', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN']}>
                <PassengerPlaceholderPage
                  title="Saved Favorites"
                  description="Your bookmarked routes, favorite buses, and frequent stops"
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <PassengerPlaceholderPage
                  title="Passenger Profile"
                  description="Manage personal account information and notification preferences"
                />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Catch-all 404 Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
