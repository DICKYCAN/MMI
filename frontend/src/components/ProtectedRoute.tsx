import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  requireAdmin?: boolean;
  allowedRoles?: string[];
}

export default function ProtectedRoute({ requireAdmin = false, allowedRoles }: ProtectedRouteProps) {
  const location = useLocation();
  const { isLoading, isAuthenticated, user } = useAuth();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center px-6">
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse"></div>
          <div className="w-12 h-12 rounded-full border-4 border-surface-container-highest border-t-primary animate-spin relative z-10" />
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (requireAdmin && !user?.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRoles = user?.roles || [];
    const isChairman = userRoles.includes('Chairman');
    
    if (!isChairman && !allowedRoles.some(role => userRoles.includes(role))) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <Outlet />;
}
