import { Navigate, useLocation } from 'react-router-dom';

import { useAuth, ROLE_HOME } from '../context/AuthContext.jsx';
import { Loader } from './ui/Loader.jsx';
import EmptyState from './ui/EmptyState.jsx';
import Button from './ui/Button.jsx';
import { ShieldAlert } from 'lucide-react';

/**
 * Route guard.
 * - Not signed in: redirected to /login (remembering where they were going).
 * - Signed in with the wrong role: shown a friendly notice, never their dashboard.
 */
export default function ProtectedRoute({ roles = [], children }) {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-loading">
        <Loader label="Checking your session…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (roles.length > 0 && !roles.includes(role)) {
    return (
      <div className="container section">
        <EmptyState
          icon={ShieldAlert}
          title="This area is not available for your account"
          text="Your account type does not have access to this page."
          action={<Button to={ROLE_HOME[role] || '/'}>Go to my dashboard</Button>}
        />
      </div>
    );
  }

  return children;
}
