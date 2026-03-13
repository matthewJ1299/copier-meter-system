import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * requiredPermission: e.g. "meters" (read) or "meters.write" (write). If user lacks it, redirect to home.
 * adminOnly: shorthand for users write (legacy). Redirect to home if no permission.
 */
const ProtectedRoute = ({ children, adminOnly = false, requiredPermission }) => {
  const { user, loading, canRead, canWrite } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const needWrite = requiredPermission?.endsWith('.write');
  const functionKey = needWrite ? requiredPermission.replace(/\.write$/, '') : requiredPermission;

  if (adminOnly) {
    if (!canWrite('users')) return <Navigate to="/" replace />;
    return children;
  }

  if (functionKey) {
    const hasAccess = needWrite ? canWrite(functionKey) : canRead(functionKey);
    if (!hasAccess) return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
