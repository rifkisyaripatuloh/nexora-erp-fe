import { Navigate, Outlet } from 'react-router-dom';
import { usePermissions } from '@/hooks/usePermissions';

export function PermissionRoute({ permission, children }) {
  const { can } = usePermissions();

  if (!can(permission)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children || <Outlet />;
}
