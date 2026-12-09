import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PanelSkeleton } from '../common/Skeletons';

export function ProtectedRoute({ children, requiredRole }) {
  const { user, token, initialized, justLoggedOut } = useSelector((state) => state.auth);
  const location = useLocation();

  if (token && !initialized) {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <PanelSkeleton rows={5} />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{ from: justLoggedOut ? '/dashboard' : location.pathname }}
        replace
      />
    );
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
