import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-wrap">
        <div className="panel">
          <p className="muted-copy">Vérification de votre session en cours...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <Navigate
        to="/dashboard"
        replace
        state={{ error: 'Accès refusé : cette page est réservée aux administrateurs.' }}
      />
    );
  }

  return children;
}
