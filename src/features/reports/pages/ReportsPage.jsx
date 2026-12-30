import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { CurrencyText } from '@/components/shared/CurrencyText';
import { ErrorState } from '@/components/shared/ErrorState';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { reportsService } from '@/services/reports.service';
import { useTranslation } from '@/i18n';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import { downloadCsv } from '@/lib/utils';

export default function ReportsPage() {
  const { t, language } = useTranslation();
  const [activeTab, setActiveTab] = useState('sales');
  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = `${today.slice(0, 8)}01`;

  const [dateFrom, setDateFrom] = useState(firstOfMonth);
  const [dateTo, setDateTo] = useState(today);
  const [asOf, setAsOf] = useState(today);

  const salesQuery = useQuery({
    queryKey: ['reports', 'sales', dateFrom, dateTo],
    queryFn: () => reportsService.getSalesReport({ dateFrom, dateTo }),
    enabled: activeTab === 'sales',
  });

  const inventoryQuery = useQuery({
    queryKey: ['reports', 'inventory'],
    queryFn: () => reportsService.getInventoryValuation(),
    enabled: activeTab === 'inventory',
  });

  const plQuery = useQuery({
    queryKey: ['reports', 'pl', dateFrom, dateTo],
    queryFn: () => reportsService.getProfitLoss({ dateFrom, dateTo }),
    enabled: activeTab === 'profitLoss',
  });

  const bsQuery = useQuery({
    queryKey: ['reports', 'bs', asOf],
    queryFn: () => reportsService.getBalanceSheet({ asOf }),
    enabled: activeTab === 'balanceSheet',
  });

  const tbQuery = useQuery({
    queryKey: ['reports', 'tb', dateFrom, dateTo],
    queryFn: () => reportsService.getTrialBalance({ dateFrom, dateTo }),
    enabled: activeTab === 'trialBalance',
  });

  const hrQuery = useQuery({
    queryKey: ['reports', 'hr', dateFrom],
    queryFn: () => {
      const d = new Date(dateFrom || today);
      return reportsService.getHrPayroll({
        month: d.getMonth() + 1,
        year: d.getFullYear(),
      });
    },
    enabled: activeTab === 'hrPayroll',
  });

  const handleExport = () => {
    if (activeTab === 'sales') {
      const rows = (salesQuery.data?.items || []).map((r) => [
        r.orderNumber || r.label || '',
        r.customerName || '',
        r.orderDate || '',
        r.subtotal ?? 0,
        r.tax ?? 0,
        r.totalAmount ?? 0,
        r.status || '',
      ]);
      downloadCsv(
        'sales-report.csv',
        ['Order No', 'Customer', 'Order Date', 'Subtotal', 'Tax', 'Total', 'Status'],
        rows
      );
    } else if (activeTab === 'inventory') {
      const rows = (inventoryQuery.data?.items || []).map((r) => [
        r.sku,
        r.productName,
        r.warehouseName,
        r.quantity,
        r.unitCost,
        r.valuation,
      ]);
      downloadCsv(
        'inventory-valuation.csv',
        ['SKU', 'Product', 'Warehouse', 'Quantity', 'Unit Cost', 'Valuation'],
        rows
      );
    } else if (activeTab === 'trialBalance') {
      const rows = (tbQuery.data?.items || []).map((r) => [
        r.code,
        r.name,
        r.debit ?? 0,
        r.credit ?? 0,
      ]);
      downloadCsv('trial-balance.csv', ['Code', 'Account', 'Debit', 'Credit'], rows);
    } else if (activeTab === 'hrPayroll') {
      const rows = (hrQuery.data?.items || []).map((r) => [
        r.employeeCode,
        r.employeeName,
        r.departmentName,
        r.baseSalary ?? 0,
        r.allowances ?? 0,
        r.deductions ?? 0,
        r.netSalary ?? 0,
      ]);
      downloadCsv(
        'hr-payroll-report.csv',
        ['Code', 'Employee', 'Department', 'Base', 'Allowances', 'Deductions', 'Net'],
        rows
      );
    }
  };

  const salesData = salesQuery.data || {};
  const invData = inventoryQuery.data || {};
  const plData = plQuery.data || {};
  const bsData = bsQuery.data || {};
  const tbData = tbQuery.data || {};
  const hrData = hrQuery.data || {};

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              {t('common.exportCsv')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              {t('common.print')}
            </Button>
          </>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="sales">{t('reports.tabs.sales')}</TabsTrigger>
          <TabsTrigger value="inventory">{t('reports.tabs.inventory')}</TabsTrigger>
          <TabsTrigger value="profitLoss">{t('reports.tabs.profitLoss')}</TabsTrigger>
          <TabsTrigger value="balanceSheet">{t('reports.tabs.balanceSheet')}</TabsTrigger>
          <TabsTrigger value="trialBalance">{t('reports.tabs.trialBalance')}</TabsTrigger>
          <TabsTrigger value="hrPayroll">{t('reports.tabs.hrPayroll')}</TabsTrigger>
        </TabsList>

        {(activeTab === 'sales' || activeTab === 'profitLoss' || activeTab === 'trialBalance' || activeTab === 'hrPayroll') && (
          <Card className="mt-4 p-4 no-print">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1">
                <Label className="text-xs">{t('reports.dateFrom')}</Label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-[170px]" />
              </div>
              {activeTab !== 'hrPayroll' && (
                <div className="space-y-1">
                  <Label className="text-xs">{t('reports.dateTo')}</Label>
                  <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-[170px]" />
                </div>
              )}
            </div>
          </Card>
        )}

        {activeTab === 'balanceSheet' && (
          <Card className="mt-4 p-4 no-print">
            <div className="space-y-1">
              <Label className="text-xs">{t('reports.asOf')}</Label>
              <Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-[180px]" />
            </div>
          </Card>
        )}

        <TabsContent value="sales" className="space-y-4">
          {salesQuery.isError ? (
            <ErrorState error={salesQuery.error} onRetry={() => salesQuery.refetch()} />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard loading={salesQuery.isLoading} title={t('reports.totalSales')} value={formatCurrency(salesData.totalSales, language)} />
                <StatCard loading={salesQuery.isLoading} title={t('reports.totalOrders')} value={formatNumber(salesData.totalOrders, language)} />
                <StatCard loading={salesQuery.isLoading} title={t('reports.averageOrder')} value={formatCurrency(salesData.averageOrder, language)} />
              </div>
              <Card className="overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('sales.orders.orderNumber')}</TableHead>
                      <TableHead>{t('sales.orders.customer')}</TableHead>
                      <TableHead>{t('common.status')}</TableHead>
                      <TableHead className="text-right">{t('common.total')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(salesData.items || []).length === 0 ? (
                      <TableRow><TableCell colSpan={4} className="p-0"><EmptyState /></TableCell></TableRow>
                    ) : (
                      salesData.items.map((row, idx) => (
                        <TableRow key={row.id || idx}>
                          <TableCell className="font-mono text-xs font-medium">{row.orderNumber || row.label || '-'}</TableCell>
                          <TableCell className="font-medium">{row.customerName || '-'}</TableCell>
                          <TableCell>{row.status || '-'}</TableCell>
                          <TableCell className="text-right font-semibold"><CurrencyText value={row.totalAmount ?? row.revenue ?? 0} /></TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          {inventoryQuery.isError ? (
            <ErrorState error={inventoryQuery.error} onRetry={() => inventoryQuery.refetch()} />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard loading={inventoryQuery.isLoading} title={t('reports.totalValuation')} value={formatCurrency(invData.totalValuation, language)} />
                <StatCard loading={inventoryQuery.isLoading} title={t('reports.totalSkus')} value={formatNumber(invData.totalSkus, language)} />
                <StatCard loading={inventoryQuery.isLoading} title={t('reports.totalUnits')} value={formatNumber(invData.totalUnits, language)} />
              </div>
              <Card className="overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU</TableHead>
                      <TableHead>{t('inventory.product')}</TableHead>
                      <TableHead>{t('inventory.warehouse')}</TableHead>
                      <TableHead className="text-right">{t('common.quantity')}</TableHead>
                      <TableHead className="text-right">{t('master.products.costPrice')}</TableHead>
                      <TableHead className="text-right">{t('inventory.valuation')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(invData.items || []).length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="p-0"><EmptyState /></TableCell></TableRow>
                    ) : (
                      invData.items.map((row, idx) => (
                        <TableRow key={row.id || idx}>
                          <TableCell className="font-mono text-xs">{row.sku}</TableCell>
                          <TableCell className="font-medium">{row.productName}</TableCell>
                          <TableCell>{row.warehouseName}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatNumber(row.quantity, language)}</TableCell>
                          <TableCell className="text-right"><CurrencyText value={row.unitCost} /></TableCell>
                          <TableCell className="text-right font-semibold"><CurrencyText value={row.valuation} /></TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="profitLoss" className="space-y-4">
          {plQuery.isError ? (
            <ErrorState error={plQuery.error} onRetry={() => plQuery.refetch()} />
          ) : (
            <Card>
              <CardHeader><CardTitle>{t('reports.tabs.profitLoss')}</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">{t('reports.revenueSection')}</h4>
                  <div className="divide-y divide-slate-100">
                    {(plData.revenues || []).map((item, idx) => (
                      <div key={idx} className="flex justify-between py-2 text-sm">
                        <span>{item.name}</span>
                        <CurrencyText value={item.amount} />
                      </div>
                    ))}
                    <div className="flex justify-between py-2 text-sm font-semibold">
                      <span>{t('dashboard.kpi.revenue')}</span>
                      <CurrencyText value={plData.totalRevenue ?? 0} className="text-emerald-700" />
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">{t('reports.expenseSection')}</h4>
                  <div className="divide-y divide-slate-100">
                    {(plData.expenses || []).map((item, idx) => (
                      <div key={idx} className="flex justify-between py-2 text-sm">
                        <span>{item.name}</span>
                        <CurrencyText value={item.amount} />
                      </div>
                    ))}
                    <div className="flex justify-between py-2 text-sm font-semibold">
                      <span>{t('dashboard.kpi.expenses')}</span>
                      <CurrencyText value={plData.totalExpenses ?? 0} className="text-rose-600" />
                    </div>
                  </div>
                </div>
                <div className="flex justify-between rounded-lg bg-slate-900 p-4 text-base font-bold text-white">
                  <span>{t('reports.netIncome')}</span>
                  <CurrencyText value={plData.netIncome ?? 0} />
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="balanceSheet" className="space-y-4">
          {bsQuery.isError ? (
            <ErrorState error={bsQuery.error} onRetry={() => bsQuery.refetch()} />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle>{t('reports.assetsSection')}</CardTitle></CardHeader>
                <CardContent className="divide-y divide-slate-100">
                  {(bsData.assets || []).map((item, idx) => (
                    <div key={idx} className="flex justify-between py-2 text-sm">
                      <span>{item.code ? `${item.code} — ${item.name}` : item.name}</span>
                      <CurrencyText value={item.balance ?? item.amount ?? 0} />
                    </div>
                  ))}
                  <div className="flex justify-between pt-3 font-bold">
                    <span>{t('common.total')}</span>
                    <CurrencyText value={bsData.totalAssets ?? 0} />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>{t('reports.liabilitiesSection')} & {t('reports.equitySection')}</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="divide-y divide-slate-100">
                    {(bsData.liabilities || []).map((item, idx) => (
                      <div key={idx} className="flex justify-between py-2 text-sm">
                        <span>{item.code ? `${item.code} — ${item.name}` : item.name}</span>
                        <CurrencyText value={item.balance ?? item.amount ?? 0} />
                      </div>
                    ))}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {(bsData.equity || []).map((item, idx) => (
                      <div key={idx} className="flex justify-between py-2 text-sm">
                        <span>{item.code ? `${item.code} — ${item.name}` : item.name}</span>
                        <CurrencyText value={item.balance ?? item.amount ?? 0} />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between border-t pt-3 font-bold">
                    <span>{t('common.total')}</span>
                    <CurrencyText value={(bsData.totalLiabilities ?? 0) + (bsData.totalEquity ?? 0)} />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="trialBalance">
          {tbQuery.isError ? (
            <ErrorState error={tbQuery.error} onRetry={() => tbQuery.refetch()} />
          ) : (
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('finance.accounts.accountCode')}</TableHead>
                    <TableHead>{t('finance.accounts.accountName')}</TableHead>
                    <TableHead className="text-right">{t('finance.journals.debit')}</TableHead>
                    <TableHead className="text-right">{t('finance.journals.credit')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(tbData.items || []).length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="p-0"><EmptyState /></TableCell></TableRow>
                  ) : (
                    tbData.items.map((row, idx) => (
                      <TableRow key={row.id || idx}>
                        <TableCell className="font-mono text-xs">{row.code}</TableCell>
                        <TableCell className="font-medium">{row.name}</TableCell>
                        <TableCell className="text-right"><CurrencyText value={row.debit ?? 0} /></TableCell>
                        <TableCell className="text-right"><CurrencyText value={row.credit ?? 0} /></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="hrPayroll">
          {hrQuery.isError ? (
            <ErrorState error={hrQuery.error} onRetry={() => hrQuery.refetch()} />
          ) : (
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('hr.employees.employeeCode')}</TableHead>
                    <TableHead>{t('hr.payroll.employee')}</TableHead>
                    <TableHead>{t('hr.employees.department')}</TableHead>
                    <TableHead className="text-right">{t('hr.payroll.baseSalary')}</TableHead>
                    <TableHead className="text-right">{t('hr.payroll.allowances')}</TableHead>
                    <TableHead className="text-right">{t('hr.payroll.deductions')}</TableHead>
                    <TableHead className="text-right">{t('hr.payroll.netSalary')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(hrData.items || []).length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="p-0"><EmptyState /></TableCell></TableRow>
                  ) : (
                    hrData.items.map((row, idx) => (
                      <TableRow key={row.id || idx}>
                        <TableCell className="font-mono text-xs">{row.employeeCode}</TableCell>
                        <TableCell className="font-medium">{row.employeeName}</TableCell>
                        <TableCell>{row.departmentName}</TableCell>
                        <TableCell className="text-right"><CurrencyText value={row.baseSalary ?? 0} /></TableCell>
                        <TableCell className="text-right"><CurrencyText value={row.allowances ?? 0} /></TableCell>
                        <TableCell className="text-right"><CurrencyText value={row.deductions ?? 0} /></TableCell>
                        <TableCell className="text-right font-semibold"><CurrencyText value={row.netSalary ?? 0} /></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
