import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/useAuthStore';
import useThemeStore from './store/useThemeStore';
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

// Driver Portal Page
import DriverConsolePage from './pages/driver/DriverConsolePage';

// Passenger Portal Pages
import PassengerHomePage from './pages/passenger/PassengerHomePage';
import PassengerLiveMapPage from './pages/passenger/PassengerLiveMapPage';
import PassengerRoutesPage from './pages/passenger/PassengerRoutesPage';
import PassengerProfilePage from './pages/passenger/PassengerProfilePage';
import NotFoundPage from './pages/NotFoundPage';

export const App = () => {
  const { initializeAuth } = useAuthStore();
  const { initTheme } = useThemeStore();

  useEffect(() => {
    initializeAuth();
    initTheme();
  }, [initializeAuth, initTheme]);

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

        {/* Driver Portal (Protected) */}
        <Route
          path="/driver"
          element={
            <ProtectedRoute allowedRoles={['ROLE_DRIVER', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN']}>
              <DriverConsolePage />
            </ProtectedRoute>
          }
        />

        {/* Passenger Portal (Public & Authenticated) */}
        <Route element={<PassengerLayout />}>
          <Route path="/" element={<PassengerLiveMapPage />} />
          <Route path="/home" element={<PassengerHomePage />} />
          <Route path="/map" element={<PassengerLiveMapPage />} />
          <Route path="/routes" element={<PassengerRoutesPage />} />
          {/* Favorites route removed per user request */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <PassengerProfilePage />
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
