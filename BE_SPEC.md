# NEXORA ERP — Backend Technical Specification (`BE_SPEC.md`)

Dokumen ini mendefinisikan arsitektur backend **NEXORA ERP** menggunakan **Node.js** dan **MySQL** yang kompatibel 100% dengan frontend [FE_SPEC.md](file:///d:/project%20kantor/web%20erp/FE_SPEC.md).

---

## 1. Technology Stack
- **Runtime:** Node.js v22 LTS (ES Modules / JavaScript)
- **Framework:** Express.js v4 / v5
- **Database:** MySQL 8.0+ (InnoDB, `utf8mb4_unicode_ci`)
- **ORM / Query Builder:** Prisma ORM (`@prisma/client` + `prisma` dengan provider `mysql`)
- **Validasi Input:** Zod
- **Autentikasi:** JWT (`jsonwebtoken`) — Access Token (15 menit) + Refresh Token (7 hari, disimpan *hashed* di tabel `refresh_tokens`)
- **Password Hashing:** `bcryptjs` (salt rounds: 10–12)
- **Keamanan:** `helmet`, `cors`, `express-rate-limit`
- **Logging:** `pino` atau `morgan`
- **Dokumentasi API:** Swagger / OpenAPI (`swagger-ui-express`)
- **Testing:** Vitest / Jest + Supertest

---

## 2. Environment Variables (`.env`)
```env
NODE_ENV=development
PORT=8000
API_PREFIX=/api/v1

DATABASE_URL="mysql://root:password@localhost:3306/nexora_erp"

JWT_ACCESS_SECRET=replace_with_long_random_access_secret
JWT_REFRESH_SECRET=replace_with_long_random_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:5173
DEFAULT_LOCALE=id
```

---

## 3. Struktur Folder Backend (Feature-Based)
```text
nexora-erp-backend/
├── prisma/
│   ├── schema.prisma           # Skema MySQL lengkap
│   ├── migrations/
│   └── seed.js                 # Seeder role, permission, SUPER_ADMIN, COA default
├── src/
│   ├── app.js                  # Express app, middleware global, mount routes
│   ├── server.js               # Entry point & graceful shutdown
│   ├── config/
│   │   ├── env.js              # Validasi environment dengan Zod
│   │   ├── database.js         # PrismaClient singleton
│   │   └── permissions.js      # Konstanta RBAC (identik dengan FE)
│   ├── middlewares/
│   │   ├── auth.middleware.js  # Verifikasi Bearer JWT
│   │   ├── rbac.middleware.js  # Cek permission (`requirePermission(...)`)
│   │   ├── validate.middleware.js # Validasi body/query/params dengan Zod
│   │   └── error.middleware.js # Global error handler (format envelope standar)
│   ├── utils/
│   │   ├── response.js         # Helper `sendSuccess`, `sendPaginated`, `sendError`
│   │   ├── pagination.js       # Parser `page`, `limit`, `search`, `sortBy`, `sortOrder`
│   │   ├── codeGenerator.js    # Auto nomor dokumen (`SO-YYYYMM-0001`, `PO-`, `INV-`, `JRN-`, `GRN-`)
│   │   └── i18n.js             # Pesan error/sukses ID & EN sesuai `Accept-Language`
│   ├── modules/
│   │   ├── auth/               # routes, controller, service, schema
│   │   ├── dashboard/
│   │   ├── master-data/        # products, categories, units, customers, suppliers, warehouses
│   │   ├── inventory/          # stocks, movements, adjustments, transfers
│   │   ├── sales/              # orders, invoices, payments
│   │   ├── purchasing/         # orders, receipts (GRN), bills, payments
│   │   ├── finance/            # accounts (COA), journals, ledger, receivables-payables
│   │   ├── hr/                 # employees, departments, attendance, leaves, payroll
│   │   ├── reports/            # sales, inventory-valuation, profit-loss, balance-sheet, trial-balance, hr-payroll
│   │   └── settings/           # company, users
│   └── routes.js               # Aggregator semua route di bawah `/api/v1`
├── tests/
├── .env.example
└── package.json
```

---

## 4. Kontrak Response & Error Standar

### 4.1 Sukses (Single / Action)
```json
{
  "success": true,
  "message": "OK",
  "data": {}
}
```

### 4.2 Sukses (Paginated List)
Query params standar: `?page=1&limit=10&search=&sortBy=&sortOrder=desc`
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

### 4.3 Error (4xx / 5xx)
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "email": ["Format email tidak valid"]
  }
}
```
Header **`Accept-Language: id | en`** dikirim otomatis oleh frontend Axios interceptor agar backend dapat mengembalikan pesan dalam Bahasa Indonesia atau Bahasa Inggris.

---

## 5. Skema Database MySQL (`nexora_erp`)

> Semua tabel menggunakan `id` (`INT UNSIGNED AUTO_INCREMENT PRIMARY KEY` atau `CHAR(36)` UUID), `created_at DATETIME`, `updated_at DATETIME`. Nilai uang menggunakan `DECIMAL(18, 2)`.

### 5.1 Auth, RBAC & Settings
- **`companies`**
  - `id`, `name`, `tax_id`, `email`, `phone`, `address`, `currency` (`IDR` default), `fiscal_start_month` (`TINYINT` default `1`)
- **`users`**
  - `id`, `name`, `email` (`UNIQUE`), `password_hash`, `role` (`SUPER_ADMIN|MANAGER|FINANCE|INVENTORY|HR|STAFF`), `department`, `permissions` (`JSON` array string, misal `["dashboard:read", "sales:read"]`), `status` (`ACTIVE|INACTIVE`), `avatar`
- **`refresh_tokens`**
  - `id`, `user_id` (FK -> `users.id`), `token_hash`, `expires_at`, `revoked_at`

### 5.2 Master Data
- **`categories`**: `id`, `code` (`UNIQUE`), `name`, `description`
- **`units`**: `id`, `code` (`UNIQUE`, simbol mis. `PCS`, `KG`, `BOX`), `name`, `description`
- **`products`**: `id`, `sku` (`UNIQUE`), `name`, `category_id` (FK -> `categories.id`), `unit_id` (FK -> `units.id`), `cost_price` (`DECIMAL(18,2)`), `selling_price` (`DECIMAL(18,2)`), `reorder_level` (`INT` default `0`), `status` (`ACTIVE|INACTIVE`)
- **`customers`**: `id`, `code` (`UNIQUE`), `name`, `contact_person`, `email`, `phone`, `tax_id`, `credit_limit` (`DECIMAL(18,2)`), `payment_terms` (`INT` hari), `address`, `status`
- **`suppliers`**: `id`, `code` (`UNIQUE`), `name`, `contact_person`, `email`, `phone`, `tax_id`, `payment_terms` (`INT` hari), `address`, `status`
- **`warehouses`**: `id`, `code` (`UNIQUE`), `name`, `location`, `manager`, `capacity` (`INT`), `address`, `status`

### 5.3 Inventory
- **`inventory_stocks`** (`UNIQUE(warehouse_id, product_id)`)
  - `id`, `warehouse_id` (FK), `product_id` (FK), `on_hand` (`INT` default `0`), `reserved` (`INT` default `0`)
  - *Computed field:* `available = on_hand - reserved`, `valuation = on_hand * products.cost_price`
- **`stock_movements`** (`INDEX(product_id, warehouse_id, created_at)`)
  - `id`, `reference`, `type` (`IN|OUT|TRANSFER|ADJUSTMENT`), `warehouse_id` (FK), `product_id` (FK), `quantity` (`INT`), `reason`, `created_by` (FK -> `users.id`)

### 5.4 Sales & Purchasing
- **`sales_orders`**: `id`, `order_number` (`UNIQUE`), `customer_id` (FK), `order_date` (`DATE`), `due_date` (`DATE`), `subtotal`, `tax`, `total_amount`, `status` (`DRAFT|CONFIRMED|SHIPPED|INVOICED|CANCELLED`), `notes`, `created_by`
- **`sales_order_items`**: `id`, `sales_order_id` (FK), `product_id` (FK), `quantity`, `unit_price`, `line_total`
- **`sales_invoices`**: `id`, `invoice_number` (`UNIQUE`), `sales_order_id` (FK nullable), `customer_id` (FK), `issue_date`, `due_date`, `total_amount`, `paid_amount`, `status` (`UNPAID|PARTIAL|PAID|OVERDUE|CANCELLED`)
- **`sales_payments`**: `id`, `invoice_id` (FK), `amount`, `payment_date`, `payment_method` (`BANK_TRANSFER|CASH|CARD|GIRO`), `reference`
- **`purchase_orders`**: `id`, `po_number` (`UNIQUE`), `supplier_id` (FK), `warehouse_id` (FK), `expected_date`, `total_amount`, `status` (`DRAFT|APPROVED|RECEIVED|CANCELLED`), `notes`, `created_by`
- **`purchase_order_items`**: `id`, `purchase_order_id` (FK), `product_id` (FK), `quantity`, `unit_price`, `line_total`
- **`goods_receipts`**: `id`, `grn_number` (`UNIQUE`), `purchase_order_id` (FK), `supplier_id` (FK), `warehouse_id` (FK), `received_date`, `status` (`RECEIVED`)
- **`vendor_bills`**: `id`, `bill_number` (`UNIQUE`), `purchase_order_id` (FK nullable), `supplier_id` (FK), `due_date`, `total_amount`, `paid_amount`, `status` (`UNPAID|PARTIAL|PAID|OVERDUE|CANCELLED`)
- **`vendor_bill_payments`**: `id`, `bill_id` (FK), `amount`, `payment_date`, `payment_method` (`BANK_TRANSFER|CASH|GIRO`), `reference`

### 5.5 Finance & Accounting
- **`accounts`** (Chart of Accounts)
  - `id`, `code` (`UNIQUE`), `name`, `type` (`ASSET|LIABILITY|EQUITY|REVENUE|EXPENSE`), `description`, `balance` (`DECIMAL(18,2)` default `0`)
- **`journal_entries`**
  - `id`, `journal_number` (`UNIQUE`), `entry_date` (`DATE`), `reference`, `description`, `total_debit`, `total_credit`, `status` (`DRAFT|POSTED`), `posted_at`, `created_by`
- **`journal_lines`**
  - `id`, `journal_entry_id` (FK), `account_id` (FK), `debit` (`DECIMAL(18,2)` default `0`), `credit` (`DECIMAL(18,2)` default `0`)

### 5.6 Human Resources (HR)
- **`departments`**: `id`, `code` (`UNIQUE`), `name`, `description`
- **`employees`**: `id`, `employee_code` (`UNIQUE`), `full_name`, `email`, `phone`, `department_id` (FK nullable), `position`, `join_date`, `base_salary` (`DECIMAL(18,2)`), `status` (`ACTIVE|INACTIVE`)
- **`attendances`** (`UNIQUE(employee_id, date)`)
  - `id`, `employee_id` (FK), `date` (`DATE`), `check_in` (`TIME`), `check_out` (`TIME`), `status` (`PRESENT|LATE|ABSENT|LEAVE`), `notes`
- **`leave_requests`**
  - `id`, `employee_id` (FK), `leave_type` (`ANNUAL|SICK|UNPAID`), `start_date`, `end_date`, `reason`, `status` (`PENDING|APPROVED|REJECTED`), `decision_note`, `decided_by`
- **`payrolls`** (`UNIQUE(employee_id, month, year)`)
  - `id`, `employee_id` (FK), `month` (`TINYINT`), `year` (`SMALLINT`), `base_salary`, `allowances`, `deductions`, `net_salary`, `status` (`PENDING|PAID`), `paid_at`

---

## 6. Pemetaan Endpoint REST API (`/api/v1`)

| Modul | Method & Path | Permission | Keterangan |
|---|---|---|---|
| **Auth** | `POST /auth/login` | Public | Return `{ user, accessToken, refreshToken }` |
| | `POST /auth/refresh` | Public | Rotate token dari `refreshToken` |
| | `POST /auth/logout` | Auth | Revoke refresh token |
| | `GET /auth/me` | Auth | Profil user login saat ini |
| | `PUT /auth/password` | Auth | Ubah kata sandi |
| **Dashboard** | `GET /dashboard/summary?period=monthly` | `dashboard:read` | Return `{ kpis, revenueExpenseSeries, salesCategorySeries, lowStockAlerts, pendingApprovals, recentTransactions }` |
| **Master Data** | `GET/POST /products`, `GET/PUT/DELETE /products/:id` | `master:*` | Sertakan `categoryName`, `unitName`, `totalStock` |
| | `GET/POST /categories`, `PUT/DELETE /categories/:id` | `master:*` | CRUD Kategori |
| | `GET/POST /units`, `PUT/DELETE /units/:id` | `master:*` | CRUD Satuan |
| | `GET/POST /customers`, `GET/PUT/DELETE /customers/:id` | `master:*` | CRUD Pelanggan |
| | `GET/POST /suppliers`, `GET/PUT/DELETE /suppliers/:id` | `master:*` | CRUD Pemasok |
| | `GET/POST /warehouses`, `GET/PUT/DELETE /warehouses/:id` | `master:*` | CRUD Gudang |
| **Inventory** | `GET /inventory/stocks` | `inventory:read` | Filter `warehouseId`, `lowStockOnly`, `search` |
| | `GET /inventory/movements` | `inventory:read` | Filter `warehouseId`, `type`, `dateFrom`, `dateTo` |
| | `POST /inventory/adjustments` | `inventory:write` | **MySQL Transaction:** update `on_hand` + insert `stock_movements` |
| | `POST /inventory/transfers` | `inventory:write` | **MySQL Transaction:** kurangi asal, tambah tujuan, catat 2 mutasi |
| **Sales** | `GET/POST /sales/orders`, `GET/PUT /sales/orders/:id` | `sales:read/write` | Multi-item SO, hitung PPN 11% di server |
| | `PATCH /sales/orders/:id/status` | `sales:approve` | Transisi `DRAFT -> CONFIRMED -> SHIPPED -> INVOICED` / `CANCELLED` |
| | `GET/POST /sales/invoices`, `GET /sales/invoices/:id` | `sales:read/write` | Daftar & buat faktur penjualan |
| | `POST /sales/invoices/:id/payments` | `sales:write` | **MySQL Transaction:** tambah `sales_payments`, update `paid_amount` & status |
| **Purchasing** | `GET/POST /purchasing/orders`, `GET/PUT /purchasing/orders/:id` | `purchasing:read/write` | Multi-item PO |
| | `PATCH /purchasing/orders/:id/status` | `purchasing:approve` | `DRAFT -> APPROVED -> RECEIVED` / `CANCELLED` |
| | `GET/POST /purchasing/receipts` | `purchasing:read/write` | GRN otomatis menambah stok gudang tujuan |
| | `GET/POST /purchasing/bills`, `POST /purchasing/bills/:id/payments` | `purchasing:read/write` | Tagihan vendor & pelunasan |
| **Finance** | `GET/POST /finance/accounts`, `PUT/DELETE /finance/accounts/:id` | `finance:read/write` | Chart of Accounts |
| | `GET/POST /finance/journals` | `finance:read/write` | Wajib validasi `totalDebit === totalCredit` (> 0) |
| | `PATCH /finance/journals/:id/post` | `finance:post` | **MySQL Transaction:** set `POSTED` + update `accounts.balance` |
| | `GET /finance/ledger?accountId=&dateFrom=&dateTo=` | `finance:read` | Return `{ entries: [...] }` dengan running balance |
| | `GET /finance/receivables-payables` | `finance:read` | Return `{ totalReceivables, overdueReceivables, totalPayables, overduePayables }` |
| **HR** | `GET/POST /hr/employees`, `PUT/DELETE /hr/employees/:id` | `hr:read/write` | CRUD Karyawan |
| | `GET/POST /hr/departments`, `PUT/DELETE /hr/departments/:id` | `hr:read/write` | CRUD Departemen + `headcount` |
| | `GET/POST /hr/attendance` | `hr:read/write` | Catat kehadiran harian |
| | `GET/POST /hr/leaves`, `PATCH /hr/leaves/:id/decision` | `hr:read/write/approve` | Pengajuan & persetujuan cuti |
| | `GET/POST /hr/payroll`, `PATCH /hr/payroll/:id/pay` | `hr:read/write/approve` | Generate slip gaji & tandai lunas |
| **Reports** | `GET /reports/sales?dateFrom=&dateTo=` | `reports:read` | `{ totalSales, totalOrders, averageOrder, items }` |
| | `GET /reports/inventory-valuation?warehouseId=` | `reports:read` | `{ totalValuation, totalSkus, totalUnits, items }` |
| | `GET /reports/profit-loss?dateFrom=&dateTo=` | `reports:read` | `{ revenues, totalRevenue, expenses, totalExpenses, netIncome }` |
| | `GET /reports/balance-sheet?asOf=` | `reports:read` | `{ assets, totalAssets, liabilities, totalLiabilities, equity, totalEquity }` |
| | `GET /reports/trial-balance?dateFrom=&dateTo=` | `reports:read` | `{ items }` (debit/credit per akun) |
| | `GET /reports/hr-payroll?month=&year=` | `reports:read` | `{ items }` (rekap gaji bulanan) |
| **Settings** | `GET/PUT /settings/company` | `settings:read/write` | Profil perusahaan |
| | `GET/POST /settings/users`, `PUT/DELETE /settings/users/:id` | `settings:read/write` | Manajemen akun & role |

---

## 7. Aturan Bisnis & Transaksi Kritis (ACID)
1. **Stok Negatif:** Operasi `OUT` atau `TRANSFER` wajib dijalankan dalam `prisma.$transaction` dan ditolak (`400 Bad Request`) bila `on_hand - reserved < quantity`.
2. **Double-Entry Accounting:** Setiap jurnal wajib memiliki minimal 2 baris dan `SUM(debit) === SUM(credit) > 0`. Saat status diubah menjadi `POSTED`, jurnal tidak dapat diubah/dihapus dan saldo akun pada `accounts` diperbarui secara atomik.
3. **Pembayaran Parsial & Lunas:** Saat menerima pembayaran invoice/bill, server memvalidasi `amount <= (total_amount - paid_amount)` lalu otomatis memperbarui status menjadi `PARTIAL` atau `PAID`.
4. **Hitung Ulang di Server:** `subtotal`, `tax` (PPN 11%), `total_amount`, dan `net_salary` selalu dihitung ulang di sisi server — jangan pernah mempercayai total akhir dari client.
5. **Seeding Awal (`prisma/seed.js`):**
   - Buat 1 `companies` default.
   - Buat 1 user `SUPER_ADMIN` (`admin@nexora.co.id`, password di-hash).
   - Seed bagan akun (COA) standar Indonesia (Kas, Bank, Piutang Usaha, Persediaan, Hutang Usaha, Modal, Penjualan, Beban Gaji, Beban Operasional).
