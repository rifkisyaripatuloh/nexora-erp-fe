import { lazy } from 'react';
import { Navigate, createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { PermissionRoute } from '@/features/auth/components/PermissionRoute';
import { PERMISSIONS } from '@/config/permissions';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const ProfilePage = lazy(() => import('@/features/auth/pages/ProfilePage'));
const UnauthorizedPage = lazy(() => import('@/features/auth/pages/UnauthorizedPage'));
const NotFoundPage = lazy(() => import('@/features/auth/pages/NotFoundPage'));

const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'));
const ProductsPage = lazy(() => import('@/features/master-data/pages/ProductsPage'));
const CustomersPage = lazy(() => import('@/features/master-data/pages/CustomersPage'));
const SuppliersPage = lazy(() => import('@/features/master-data/pages/SuppliersPage'));
const WarehousesPage = lazy(() => import('@/features/master-data/pages/WarehousesPage'));
const InventoryPage = lazy(() => import('@/features/inventory/pages/InventoryPage'));
const SalesOrdersPage = lazy(() => import('@/features/sales/pages/SalesOrdersPage'));
const SalesInvoicesPage = lazy(() => import('@/features/sales/pages/SalesInvoicesPage'));
const PurchaseOrdersPage = lazy(() => import('@/features/purchasing/pages/PurchaseOrdersPage'));
const PurchasingBillsPage = lazy(() => import('@/features/purchasing/pages/PurchasingBillsPage'));
const AccountsPage = lazy(() => import('@/features/finance/pages/AccountsPage'));
const JournalsPage = lazy(() => import('@/features/finance/pages/JournalsPage'));
const LedgerPage = lazy(() => import('@/features/finance/pages/LedgerPage'));
const EmployeesPage = lazy(() => import('@/features/hr/pages/EmployeesPage'));
const AttendancePage = lazy(() => import('@/features/hr/pages/AttendancePage'));
const PayrollPage = lazy(() => import('@/features/hr/pages/PayrollPage'));
const ReportsPage = lazy(() => import('@/features/reports/pages/ReportsPage'));
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage'));

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: '/dashboard',
            element: (
              <PermissionRoute permission={PERMISSIONS.DASHBOARD_READ}>
                <DashboardPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/master/products',
            element: (
              <PermissionRoute permission={PERMISSIONS.MASTER_READ}>
                <ProductsPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/master/customers',
            element: (
              <PermissionRoute permission={PERMISSIONS.MASTER_READ}>
                <CustomersPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/master/suppliers',
            element: (
              <PermissionRoute permission={PERMISSIONS.MASTER_READ}>
                <SuppliersPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/master/warehouses',
            element: (
              <PermissionRoute permission={PERMISSIONS.MASTER_READ}>
                <WarehousesPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/inventory',
            element: (
              <PermissionRoute permission={PERMISSIONS.INVENTORY_READ}>
                <InventoryPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/sales/orders',
            element: (
              <PermissionRoute permission={PERMISSIONS.SALES_READ}>
                <SalesOrdersPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/sales/invoices',
            element: (
              <PermissionRoute permission={PERMISSIONS.SALES_READ}>
                <SalesInvoicesPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/purchasing/orders',
            element: (
              <PermissionRoute permission={PERMISSIONS.PURCHASING_READ}>
                <PurchaseOrdersPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/purchasing/bills',
            element: (
              <PermissionRoute permission={PERMISSIONS.PURCHASING_READ}>
                <PurchasingBillsPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/finance/accounts',
            element: (
              <PermissionRoute permission={PERMISSIONS.FINANCE_READ}>
                <AccountsPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/finance/journals',
            element: (
              <PermissionRoute permission={PERMISSIONS.FINANCE_READ}>
                <JournalsPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/finance/ledger',
            element: (
              <PermissionRoute permission={PERMISSIONS.FINANCE_READ}>
                <LedgerPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/hr/employees',
            element: (
              <PermissionRoute permission={PERMISSIONS.HR_READ}>
                <EmployeesPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/hr/attendance',
            element: (
              <PermissionRoute permission={PERMISSIONS.HR_READ}>
                <AttendancePage />
              </PermissionRoute>
            ),
          },
          {
            path: '/hr/payroll',
            element: (
              <PermissionRoute permission={PERMISSIONS.HR_READ}>
                <PayrollPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/reports',
            element: (
              <PermissionRoute permission={PERMISSIONS.REPORTS_READ}>
                <ReportsPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/settings',
            element: (
              <PermissionRoute permission={PERMISSIONS.SETTINGS_READ}>
                <SettingsPage />
              </PermissionRoute>
            ),
          },
          {
            path: '/profile',
            element: <ProfilePage />,
          },
          {
            path: '/unauthorized',
            element: <UnauthorizedPage />,
          },
          {
            path: '*',
            element: <NotFoundPage />,
          },
        ],
      },
    ],
  },
]);
