import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/useAuthStore';
import ProtectedRoute from './components/common/ProtectedRoute';

// Layouts
import AdminLayout from './components/layout/AdminLayout';
import PassengerLayout from './components/layout/PassengerLayout';
import PublicLayout from './components/layout/PublicLayout';

// Public Pages
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';

// Admin Portal Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminLiveMapPage from './pages/admin/AdminLiveMapPage';
import AdminBusesPage from './pages/admin/AdminBusesPage';
import AdminDriversPage from './pages/admin/AdminDriversPage';
import AdminRoutesPage from './pages/admin/AdminRoutesPage';
import AdminStopsPage from './pages/admin/AdminStopsPage';
import AdminTripsPage from './pages/admin/AdminTripsPage';
import AdminMaintenancePage from './pages/admin/AdminMaintenancePage';
import AdminAlertsPage from './pages/admin/AdminAlertsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

// Passenger Portal Pages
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
          <Route path="live-map" element={<AdminLiveMapPage />} />
          <Route path="buses" element={<AdminBusesPage />} />
          <Route path="drivers" element={<AdminDriversPage />} />
          <Route path="routes" element={<AdminRoutesPage />} />
          <Route path="stops" element={<AdminStopsPage />} />
          <Route path="trips" element={<AdminTripsPage />} />
          <Route path="maintenance" element={<AdminMaintenancePage />} />
          <Route path="alerts" element={<AdminAlertsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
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
