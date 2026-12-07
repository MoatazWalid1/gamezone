import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

// Usage: <ProtectedRoute><Checkout /></ProtectedRoute>
//        <ProtectedRoute roles={['ADMIN', 'STAFF']}><Dashboard /></ProtectedRoute>
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="container">
        <p className="muted">Loading...</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <main className="container">
        <h1>Access denied</h1>
        <p className="muted">You don't have permission to view this page.</p>
      </main>
    );
  }

  return children;
}