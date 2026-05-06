import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const location = useLocation();
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl signature-gradient mb-6 animate-pulse" />
          <h1 className="text-2xl font-bold text-on-surface mb-2">Memeriksa sesi aman Anda</h1>
          <p className="text-on-surface-variant">
            Kami sedang memastikan akun yang aktif masih valid sebelum membuka area member.
          </p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
