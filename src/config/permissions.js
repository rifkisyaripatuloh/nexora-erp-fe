export const PERMISSIONS = {
  DASHBOARD_READ: 'dashboard:read',
  MASTER_READ: 'master:read',
  MASTER_WRITE: 'master:write',
  MASTER_DELETE: 'master:delete',
  INVENTORY_READ: 'inventory:read',
  INVENTORY_WRITE: 'inventory:write',
  SALES_READ: 'sales:read',
  SALES_WRITE: 'sales:write',
  SALES_APPROVE: 'sales:approve',
  PURCHASING_READ: 'purchasing:read',
  PURCHASING_WRITE: 'purchasing:write',
  PURCHASING_APPROVE: 'purchasing:approve',
  FINANCE_READ: 'finance:read',
  FINANCE_WRITE: 'finance:write',
  FINANCE_POST: 'finance:post',
  HR_READ: 'hr:read',
  HR_WRITE: 'hr:write',
  HR_APPROVE: 'hr:approve',
  REPORTS_READ: 'reports:read',
  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',
};

export function hasPermission(user, required) {
  if (!required) return true;
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;

  const userPermissions = Array.isArray(user.permissions) ? user.permissions : [];
  if (userPermissions.includes('*')) return true;

  if (Array.isArray(required)) {
    return required.some((perm) => userPermissions.includes(perm));
  }
  return userPermissions.includes(required);
}
