import { useCallback } from 'react';
import { hasPermission } from '@/config/permissions';
import { useAuthStore } from '@/features/auth/stores/authStore';

export function usePermissions() {
  const user = useAuthStore((state) => state.user);

  const can = useCallback(
    (required) => hasPermission(user, required),
    [user]
  );

  return { user, can };
}
