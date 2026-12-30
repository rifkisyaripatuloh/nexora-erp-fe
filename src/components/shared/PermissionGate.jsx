import { usePermissions } from '@/hooks/usePermissions';

export function PermissionGate({ permission, fallback = null, children }) {
  const { can } = usePermissions();
  if (!can(permission)) return fallback;
  return children;
}
