import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRoleNames = (user?.roles || []).map((r) => (typeof r === 'string' ? r : r.name));
    const hasPermission = allowedRoles.some((role) => userRoleNames.includes(role));

    if (!hasPermission) {
      // If user is admin trying to access passenger area or vice versa, redirect them to appropriate landing
      if (userRoleNames.includes('ROLE_ADMIN') || userRoleNames.includes('ROLE_SUPER_ADMIN')) {
        return <Navigate to="/admin/dashboard" replace />;
      }
      return <Navigate to="/" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
