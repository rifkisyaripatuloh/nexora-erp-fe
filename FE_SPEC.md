# NEXORA ERP — Frontend Technical Specification (`FE_SPEC.md`)

## 1. Overview & Localization
**NEXORA ERP** is an enterprise resource planning web application built for Indonesian and multinational mid-to-enterprise businesses.
- **Default Language:** Bahasa Indonesia (`id`)
- **Supported Languages:** Bahasa Indonesia (`id`), English (`en`) via live language switcher persisted in Zustand/localStorage
- **API Integration Mode:** Strictly RESTful backend via `VITE_API_BASE_URL` (no hardcoded production mock data; all lists, forms, KPIs, and reports query real API endpoints and render proper loading, empty, error, and success states).

---

## 2. Technology Stack (JavaScript ES2024 — No TypeScript)
- **Runtime / Build:** React 19 + Vite 6 (`.js`, `.jsx` only)
- **Styling & UI:** Tailwind CSS v3 + shadcn/ui (`components.json` with `tsx: false`) + Lucide React
- **Routing:** React Router DOM v7 (route-based `React.lazy` + `Suspense`)
- **State Management:**
  - Server state: TanStack Query v5 (`@tanstack/react-query`)
  - Global UI & Auth state: Zustand (`zustand` with `persist`)
- **Networking:** Axios (`axios`) with JWT Bearer interceptor and automatic refresh-token queue
- **Forms & Validation:** React Hook Form + Zod (`@hookform/resolvers/zod`)
- **Data Tables:** TanStack Table v8 (`@tanstack/react-table`)
- **Analytics & Charts:** Recharts (`recharts`)
- **Testing:** Vitest + React Testing Library + jsdom

---

## 3. Feature-Based Folder Structure
```text
src/
├── app/
│   ├── App.jsx
│   ├── providers.jsx          # QueryClientProvider, Toaster, i18n sync
│   └── router.jsx             # Lazy-loaded routes + Protected/Permission guards
├── assets/
├── components/
│   ├── ui/                    # shadcn/ui primitives (Button, Input, Dialog, Table, Select, Badge, Tabs, Card, etc.)
│   ├── shared/                # Reusable enterprise components (DataTable, PageHeader, StatCard, StatusBadge, FormField, ConfirmDialog, EmptyState, ErrorState, PermissionGate, CurrencyText)
│   └── layout/                # AppLayout, Sidebar, Topbar, Breadcrumbs, LanguageSwitcher
├── config/
│   ├── env.js                 # Environment config (VITE_API_BASE_URL, defaults)
│   ├── navigation.js          # Sidebar nav groups + required permissions
│   └── permissions.js         # RBAC permission constants & role helpers
├── features/
│   ├── auth/                  # Login, Profile/Change Password, Zustand auth store, guards, auth API
│   ├── dashboard/             # Executive KPIs, analytics charts, low-stock alerts, recent activities
│   ├── master-data/           # Products, Categories & Units, Customers, Suppliers, Warehouses
│   ├── inventory/             # Stock Levels, Stock Movements, Stock Adjustment & Transfer
│   ├── sales/                 # Sales Orders, Invoices & Payments
│   ├── purchasing/            # Purchase Orders, Goods Receipts & Vendor Bills
│   ├── finance/               # Chart of Accounts, Journal Entries, General Ledger, AR/AP Summary
│   ├── hr/                    # Employees, Departments, Attendance, Leave Requests, Payroll
│   ├── reports/               # Sales, Inventory Valuation, Profit & Loss, Balance Sheet, HR Payroll Reports
│   └── settings/              # Company & User Profile / Preferences
├── hooks/
│   ├── useDebounce.js
│   ├── usePagination.js
│   └── usePermissions.js
├── i18n/
│   ├── index.js               # Translation hook `useTranslation()` & `t(key, params)`
│   ├── id.js                  # Bahasa Indonesia dictionary (default)
│   └── en.js                  # English dictionary
├── lib/
│   ├── axios.js               # Axios instance + auth/refresh/error interceptors
│   ├── formatters.js          # Currency (IDR/USD), Date, Number, CSV exporter
│   ├── queryClient.js         # TanStack Query client config
│   └── utils.js               # `cn()` helper and shared utilities
└── services/                  # Pure API service functions separated from UI
    ├── auth.service.js
    ├── dashboard.service.js
    ├── masterData.service.js
    ├── inventory.service.js
    ├── sales.service.js
    ├── purchasing.service.js
    ├── finance.service.js
    ├── hr.service.js
    └── reports.service.js
```

---

## 4. Visual Design Tokens
- **Sidebar Surface:** Dark Navy `#0F172A` (`slate-950`/`#0B1324`), border `#1E293B`, active item `#2563EB` / `#1E3A8A`
- **Page Canvas:** Light Gray `#F8FAFC`
- **Content Cards / Modals / Tables:** Pure White `#FFFFFF` with `#E2E8F0` 1px border and subtle elevation
- **Primary Accent:** Enterprise Blue `#2563EB` (hover `#1D4ED8`)
- **Semantic Status Colors:**
  - Success / Paid / Posted / Present: Emerald (`#059669` / `#ECFDF5`)
  - Warning / Pending / Partial / Low Stock: Amber (`#D97706` / `#FFFBEB`)
  - Danger / Overdue / Cancelled / Rejected / Out of Stock: Rose (`#E11D48` / `#FFF1F2`)
  - Info / Draft / In Transit: Sky/Blue (`#0284C7` / `#F0F9FF`)
- **Typography:** `Inter` (`font-sans`), numeric columns use `tabular-nums`

---

## 5. Backend REST API Contract (`/api/v1`)
Base URL configured via `VITE_API_BASE_URL` (default `http://localhost:8000/api/v1`).

### 5.1 Standard Response Envelope
**Single / Action Response:**
```json
{
  "success": true,
  "message": "OK",
  "data": {}
}
```
**Paginated List Response:**
```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 120,
    "totalPages": 12
  }
}
```
**Query Parameters for All Lists:**
`?page=1&limit=10&search=&sortBy=&sortOrder=desc` (+ module-specific filters such as `status`, `warehouseId`, `dateFrom`, `dateTo`, `categoryId`, `departmentId`).

**Error Envelope (4xx / 5xx):**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "field": ["Error description"]
  }
}
```

### 5.2 Endpoints by Module
- **Auth:**
  - `POST /auth/login` (`{ email, password }`) -> `{ user, accessToken, refreshToken }`
  - `POST /auth/refresh` (`{ refreshToken }`) -> `{ accessToken, refreshToken }`
  - `POST /auth/logout`
  - `GET /auth/me` -> `{ id, name, email, role, permissions[], avatar, department }`
  - `PUT /auth/password` (`{ currentPassword, newPassword }`)
- **Dashboard:**
  - `GET /dashboard/summary?period=monthly` -> `{ kpis, revenueExpenseSeries[], salesCategorySeries[], lowStockAlerts[], pendingApprovals[], recentTransactions[] }`
- **Master Data:**
  - `GET/POST /products`, `GET/PUT/DELETE /products/:id`
  - `GET/POST /categories`, `PUT/DELETE /categories/:id`
  - `GET/POST /units`, `PUT/DELETE /units/:id`
  - `GET/POST /customers`, `GET/PUT/DELETE /customers/:id`
  - `GET/POST /suppliers`, `GET/PUT/DELETE /suppliers/:id`
  - `GET/POST /warehouses`, `GET/PUT/DELETE /warehouses/:id`
- **Inventory:**
  - `GET /inventory/stocks` (filter by `warehouseId`, `categoryId`, `lowStockOnly`)
  - `GET /inventory/movements` (filter by `type`, `warehouseId`, `dateFrom`, `dateTo`)
  - `POST /inventory/adjustments` (`{ warehouseId, productId, type: 'IN'|'OUT'|'ADJUSTMENT', quantity, reason, reference }`)
  - `POST /inventory/transfers` (`{ fromWarehouseId, toWarehouseId, productId, quantity, notes }`)
- **Sales & Purchasing:**
  - `GET/POST /sales/orders`, `GET/PUT /sales/orders/:id`, `PATCH /sales/orders/:id/status` (`{ status }`)
  - `GET/POST /sales/invoices`, `GET /sales/invoices/:id`, `POST /sales/invoices/:id/payments`
  - `GET/POST /purchasing/orders`, `GET/PUT /purchasing/orders/:id`, `PATCH /purchasing/orders/:id/status`
  - `GET/POST /purchasing/receipts` (Goods Receipt Note), `GET/POST /purchasing/bills`, `POST /purchasing/bills/:id/payments`
- **Finance & Accounting:**
  - `GET/POST /finance/accounts`, `PUT/DELETE /finance/accounts/:id` (Chart of Accounts)
  - `GET/POST /finance/journals`, `GET /finance/journals/:id`, `PATCH /finance/journals/:id/post` (Double-entry debit == credit)
  - `GET /finance/ledger?accountId=&dateFrom=&dateTo=` (General Ledger)
  - `GET /finance/receivables-payables` (AR/AP aging & summary)
- **Human Resources (HR):**
  - `GET/POST /hr/employees`, `GET/PUT/DELETE /hr/employees/:id`
  - `GET/POST /hr/departments`, `PUT/DELETE /hr/departments/:id`
  - `GET/POST /hr/attendance` (`{ employeeId, date, checkIn, checkOut, status, notes }`)
  - `GET/POST /hr/leaves`, `PATCH /hr/leaves/:id/decision` (`{ status: 'APPROVED'|'REJECTED', note }`)
  - `GET/POST /hr/payroll`, `PATCH /hr/payroll/:id/pay`
- **Reports:**
  - `GET /reports/sales?dateFrom=&dateTo=&groupBy=`
  - `GET /reports/inventory-valuation?warehouseId=`
  - `GET /reports/profit-loss?dateFrom=&dateTo=`
  - `GET /reports/balance-sheet?asOf=`
  - `GET /reports/trial-balance?dateFrom=&dateTo=`
  - `GET /reports/hr-payroll?month=&year=`
- **Users / Settings (Admin):**
  - `GET/POST /settings/users`, `PUT/DELETE /settings/users/:id`
  - `GET/PUT /settings/company`

---

## 6. Permission Matrix (RBAC)
Permissions follow `<module>:<action>` strings returned in `user.permissions` (or granted implicitly if `user.role === 'SUPER_ADMIN'` or `'*'`):
- `dashboard:read`
- `master:read`, `master:write`, `master:delete`
- `inventory:read`, `inventory:write`
- `sales:read`, `sales:write`, `sales:approve`
- `purchasing:read`, `purchasing:write`, `purchasing:approve`
- `finance:read`, `finance:write`, `finance:post`
- `hr:read`, `hr:write`, `hr:approve`
- `reports:read`
- `settings:read`, `settings:write`
