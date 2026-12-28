import type { ReactElement } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { GUEST_CV_ID } from '../services/guestCv';

interface ProtectedRouteProps {
  children: ReactElement;
  /** The page also works without an account, with the CV of this browser. */
  allowGuest?: boolean;
}

export function ProtectedRoute({ children, allowGuest = false }: ProtectedRouteProps): ReactElement {
  const { id } = useParams();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="loading-spinner">Cargando sesión...</div>;
  }

  if (isAuthenticated && id === GUEST_CV_ID) {
    return <Navigate to="/cvs" replace />;
  }

  const isGuestPage = allowGuest && (id === undefined || id === GUEST_CV_ID);
  if (!isAuthenticated && !isGuestPage) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
