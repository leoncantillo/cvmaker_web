import type { ReactElement } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { GUEST_CV_ID } from '../services/guestCv';

interface ProtectedRouteProps {
  children: ReactElement;
  /** The page also works without premium, with the CV of this browser. */
  allowGuest?: boolean;
}

export function ProtectedRoute({ children, allowGuest = false }: ProtectedRouteProps): ReactElement {
  const { id } = useParams();
  const { user, isAuthenticated, isLoading, isUnreachable, retry } = useAuth();

  if (isLoading) {
    return <div className="loading-banner">Cargando sesión...</div>;
  }

  // Otherwise the person would look signed out, or see the CV of this browser instead of theirs
  if (isUnreachable) {
    return (
      <div className="error-banner" role="alert">
        <span>No se pudo cargar tu cuenta. Tu sesión sigue abierta.</span>
        <button type="button" className="btn-secondary" onClick={retry}>Reintentar</button>
      </div>
    );
  }

  // The pages of CVs work with the ones of the account or with the one of this browser, never both
  if (isAuthenticated && id !== undefined && (id === GUEST_CV_ID) === user?.plan.isPremium) {
    return <Navigate to="/cvs" replace />;
  }

  const isGuestPage = allowGuest && (id === undefined || id === GUEST_CV_ID);
  if (!isAuthenticated && !isGuestPage) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
