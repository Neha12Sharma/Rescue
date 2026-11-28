import React, { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

/**
 * RequireAuth protects a route based on authentication and optional role.
 *   - If not logged in, redirects to the login page (path can be customized).
 *   - If a role list is provided, the user must have one of the allowed roles.
 */
export default function RequireAuth({ children, allowedRoles = [] }) {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  if (!user) {
    // Not logged in – send to admin login (adjust if you have separate login pages)
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    // User logged in but lacks required role – fallback to home or 403 placeholder
    return <Navigate to="/" replace />;
  }

  return children;
}
