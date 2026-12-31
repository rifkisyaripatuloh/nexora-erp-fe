import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  DollarSign,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { ErrorState } from '@/components/shared/ErrorState';
import { EmptyState } from '@/components/shared/EmptyState';
import { CurrencyText } from '@/components/shared/CurrencyText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { dashboardService } from '@/services/dashboard.service';
import { useTranslation } from '@/i18n';
import { formatCurrency, formatDate, formatNumber } from '@/lib/formatters';

export default function DashboardPage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('monthly');

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['dashboard', 'summary', period],
    queryFn: () => dashboardService.getSummary({ period }),
  });

  const kpis = data?.kpis || {};
  const revenueExpenseSeries = Array.isArray(data?.revenueExpenseSeries)
    ? data.revenueExpenseSeries
    : [];
  const salesCategorySeries = Array.isArray(data?.salesCategorySeries)
    ? data.salesCategorySeries
    : [];
  const lowStockAlerts = Array.isArray(data?.lowStockAlerts)
    ? data.lowStockAlerts
    : [];
  const pendingApprovals = Array.isArray(data?.pendingApprovals)
    ? data.pendingApprovals
    : [];
  const recentTransactions = Array.isArray(data?.recentTransactions)
    ? data.recentTransactions
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        actions={
          <>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[140px] bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">{t('dashboard.period.monthly')}</SelectItem>
                <SelectItem value="quarterly">{t('dashboard.period.quarterly')}</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </Button>
          </>
        }
      />

      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              loading={isLoading}
              title={t('dashboard.kpi.revenue')}
              value={formatCurrency(kpis.totalRevenue ?? kpis.revenue, language)}
              trend={kpis.revenueGrowth}
              icon={DollarSign}
            />
            <StatCard
              loading={isLoading}
              title={t('dashboard.kpi.expenses')}
              value={formatCurrency(kpis.totalExpenses ?? kpis.expenses, language)}
              trend={kpis.expensesGrowth}
              icon={TrendingDown}
            />
            <StatCard
              loading={isLoading}
              title={t('dashboard.kpi.netProfit')}
              value={formatCurrency(kpis.netProfit, language)}
              trend={kpis.profitGrowth}
              icon={TrendingUp}
              iconClassName="border-emerald-200 bg-emerald-50/70 text-veridian"
            />
            <StatCard
              loading={isLoading}
              title={t('dashboard.kpi.lowStockCount')}
              value={formatNumber(kpis.lowStockCount ?? lowStockAlerts.length, language)}
              icon={AlertTriangle}
              iconClassName="border-amber-200 bg-amber-50/70 text-amber-700"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              loading={isLoading}
              title={t('dashboard.kpi.inventoryValue')}
              value={formatCurrency(kpis.inventoryValue, language)}
              icon={Boxes}
            />
            <StatCard
              loading={isLoading}
              title={t('dashboard.kpi.receivables')}
              value={formatCurrency(kpis.totalReceivables ?? kpis.receivables, language)}
              icon={Wallet}
            />
            <StatCard
              loading={isLoading}
              title={t('dashboard.kpi.payables')}
              value={formatCurrency(kpis.totalPayables ?? kpis.payables, language)}
              icon={ClipboardList}
            />
            <StatCard
              loading={isLoading}
              title={t('dashboard.kpi.employees')}
              value={formatNumber(kpis.activeEmployees, language)}
              icon={Users}
            />
          </div>

          <Card className="bg-ink-950 border-ink-800 text-white">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400 mr-2">
                  // {t('dashboard.quickActions')}
                </span>
                <Button size="sm" onClick={() => navigate('/sales/orders')}>
                  <Plus className="h-4 w-4" />
                  {t('dashboard.createSo')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white hover:border-white/30"
                  onClick={() => navigate('/purchasing/orders')}
                >
                  <Plus className="h-4 w-4" />
                  {t('dashboard.createPo')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white hover:border-white/30"
                  onClick={() => navigate('/inventory')}
                >
                  <Boxes className="h-4 w-4" />
                  {t('dashboard.adjustStock')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white hover:border-white/30"
                  onClick={() => navigate('/finance/journals')}
                >
                  <Plus className="h-4 w-4" />
                  {t('dashboard.createJournal')}
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{t('dashboard.charts.revenueVsExpense')}</CardTitle>
                <CardDescription>
                  {t('dashboard.charts.revenueVsExpenseSub')}
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {revenueExpenseSeries.length === 0 ? (
                  <EmptyState />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueExpenseSeries}>
                      <defs>
                        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.18} />
                          <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C2410C" stopOpacity={0.16} />
                          <stop offset="95%" stopColor="#C2410C" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="2 4" stroke="#E2E0D8" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'JetBrains Mono' }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
                        tickFormatter={(val) =>
                          val >= 1_000_000 ? `${(val / 1_000_000).toFixed(0)}M` : val
                        }
                      />
                      <Tooltip
                        formatter={(val) => formatCurrency(val, language)}
                        contentStyle={{
                          borderRadius: '6px',
                          borderColor: '#E2E0D8',
                          fontSize: '12px',
                          boxShadow: '0 4px 12px rgba(15,23,42,0.06)',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name={t('dashboard.charts.revenueSeries')}
                        stroke="#1D4ED8"
                        strokeWidth={2}
                        fill="url(#revGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="expense"
                        name={t('dashboard.charts.expenseSeries')}
                        stroke="#C2410C"
                        strokeWidth={2}
                        fill="url(#expGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('dashboard.charts.salesByCategory')}</CardTitle>
                <CardDescription>
                  {t('dashboard.charts.salesByCategorySub')}
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {salesCategorySeries.length === 0 ? (
                  <EmptyState />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesCategorySeries} layout="vertical">
                      <CartesianGrid strokeDasharray="2 4" stroke="#E2E0D8" />
                      <XAxis type="number" tick={{ fontSize: 10, fill: '#64748B', fontFamily: 'JetBrains Mono' }} />
                      <YAxis
                        dataKey="category"
                        type="category"
                        width={96}
                        tick={{ fontSize: 11, fill: '#475569' }}
                      />
                      <Tooltip
                        formatter={(val) => formatCurrency(val, language)}
                        contentStyle={{
                          borderRadius: '6px',
                          borderColor: '#E2E0D8',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="value" fill="#0D1321" radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  {t('dashboard.lowStockTitle')}
                </CardTitle>
                <Button
                  variant="link"
                  size="sm"
                  className="px-0 h-auto"
                  onClick={() => navigate('/inventory')}
                >
                  {t('common.view')}
                </Button>
              </CardHeader>
              <CardContent>
                {lowStockAlerts.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    {t('dashboard.lowStockEmpty')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {lowStockAlerts.slice(0, 6).map((item, idx) => (
                      <div key={item.id || idx} className="flex items-center justify-between py-2.5 gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {item.productName || item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.sku} · {item.warehouseName || '-'}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-rose-600 tabular-nums">
                            {item.available ?? item.onHand ?? item.quantity ?? 0}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Min {item.reorderLevel}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('dashboard.pendingApprovalsTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                {pendingApprovals.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    {t('dashboard.pendingApprovalsEmpty')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {pendingApprovals.slice(0, 6).map((doc, idx) => (
                      <div key={doc.type || doc.id || idx} className="flex items-center justify-between py-2.5 gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {t(`dashboard.approvalTypes.${doc.type}`) || doc.label || doc.reference || doc.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {doc.type}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (doc.type === 'LEAVE_REQUEST') navigate('/hr/attendance');
                            else if (doc.type === 'PURCHASE_ORDER') navigate('/purchasing/orders');
                            else if (doc.type === 'JOURNAL_ENTRY') navigate('/finance/journals');
                          }}
                          className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200 tabular-nums hover:bg-amber-100 transition-colors"
                        >
                          {formatNumber(doc.count ?? 0, language)}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('dashboard.recentTransactionsTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                {recentTransactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    {t('dashboard.recentTransactionsEmpty')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentTransactions.slice(0, 6).map((tx, idx) => (
                      <div key={tx.id || idx} className="flex items-center justify-between py-2.5 gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {tx.reference || tx.description}
                          </p>
                          <p className="text-xs text-slate-500">
                            {tx.party || tx.partyName || tx.type} · {formatDate(tx.date, language)}
                          </p>
                        </div>
                        <CurrencyText
                          value={tx.amount}
                          className="text-sm font-semibold text-slate-900"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
