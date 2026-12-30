import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CurrencyText } from '@/components/shared/CurrencyText';
import { FormField } from '@/components/shared/FormField';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { hrService } from '@/services/hr.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

export default function PayrollPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const paging = usePagination();
  const [modalOpen, setModalOpen] = useState(false);

  const payrollQuery = useQuery({
    queryKey: ['hr', 'payroll', paging.queryParams],
    queryFn: () => hrService.listPayroll(paging.queryParams),
  });

  const empLookup = useQuery({
    queryKey: ['hr', 'employees', 'lookup'],
    queryFn: () => hrService.listEmployees({ page: 1, limit: 100 }),
  });

  const now = new Date();
  const schema = useMemo(
    () =>
      z.object({
        employeeId: z.string().min(1, t('validation.required')),
        month: z.coerce.number().min(1).max(12),
        year: z.coerce.number().min(2020).max(2100),
        baseSalary: z.coerce.number().min(0, t('validation.nonNegative')),
        allowances: z.coerce.number().min(0, t('validation.nonNegative')),
        deductions: z.coerce.number().min(0, t('validation.nonNegative')),
      }),
    [t]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      employeeId: '',
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      baseSalary: 0,
      allowances: 0,
      deductions: 0,
    },
  });

  const netPreview =
    Number(form.watch('baseSalary') || 0) +
    Number(form.watch('allowances') || 0) -
    Number(form.watch('deductions') || 0);

  const createMutation = useMutation({
    mutationFn: (vals) =>
      hrService.generatePayroll({
        employeeId: vals.employeeId,
        month: Number(vals.month),
        year: Number(vals.year),
        allowances: Number(vals.allowances || 0),
        deductions: Number(vals.deductions || 0),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr', 'payroll'] });
      toast.success(t('common.successSaved'));
      setModalOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const payMutation = useMutation({
    mutationFn: (id) => hrService.markPayrollPaid(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr', 'payroll'] });
      toast.success(t('common.successAction'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const employees = empLookup.data?.items || [];

  const columns = [
    {
      id: 'period',
      header: t('hr.payroll.period'),
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium">
          {String(row.original.month).padStart(2, '0')}/{row.original.year}
        </span>
      ),
    },
    {
      id: 'employee',
      header: t('hr.payroll.employee'),
      cell: ({ row }) => row.original.employeeName || row.original.employee?.fullName || '-',
    },
    {
      accessorKey: 'baseSalary',
      header: t('hr.payroll.baseSalary'),
      cell: ({ row }) => <CurrencyText value={row.original.baseSalary ?? 0} />,
    },
    {
      accessorKey: 'allowances',
      header: t('hr.payroll.allowances'),
      cell: ({ row }) => <CurrencyText value={row.original.allowances ?? 0} className="text-emerald-700" />,
    },
    {
      accessorKey: 'deductions',
      header: t('hr.payroll.deductions'),
      cell: ({ row }) => <CurrencyText value={row.original.deductions ?? 0} className="text-rose-600" />,
    },
    {
      accessorKey: 'netSalary',
      header: t('hr.payroll.netSalary'),
      cell: ({ row }) => <CurrencyText value={row.original.netSalary ?? 0} className="font-semibold" />,
    },
    {
      accessorKey: 'status',
      header: t('common.status'),
      cell: ({ row }) => <StatusBadge status={row.original.status || 'PENDING'} />,
    },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <PermissionGate permission={PERMISSIONS.HR_APPROVE}>
          {row.original.status !== 'PAID' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => payMutation.mutate(row.original.id)}
              disabled={payMutation.isPending}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {t('hr.payroll.markPaid')}
            </Button>
          )}
        </PermissionGate>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('hr.payroll.title')}
        subtitle={t('hr.payroll.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.HR_WRITE}>
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              {t('hr.payroll.generatePayroll')}
            </Button>
          </PermissionGate>
        }
      />

      <DataTable
        columns={columns}
        data={payrollQuery.data?.items || []}
        meta={payrollQuery.data?.meta}
        loading={payrollQuery.isLoading}
        error={payrollQuery.error}
        onRetry={() => payrollQuery.refetch()}
        search={paging.search}
        onSearchChange={paging.setSearch}
        onPageChange={paging.setPage}
        onLimitChange={paging.setLimit}
      />

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('hr.payroll.generatePayroll')}</DialogTitle></DialogHeader>
          <form onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))} className="space-y-4" noValidate>
            <FormField label={t('hr.payroll.employee')} required error={form.formState.errors.employeeId?.message}>
              <Select
                value={form.watch('employeeId') || undefined}
                onValueChange={(val) => {
                  form.setValue('employeeId', val);
                  const emp = employees.find((e) => String(e.id) === val);
                  if (emp?.baseSalary != null) form.setValue('baseSalary', emp.baseSalary);
                }}
              >
                <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id} value={String(e.id)}>{e.fullName || e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('hr.payroll.month')}>
                <Input type="number" min="1" max="12" {...form.register('month')} />
              </FormField>
              <FormField label={t('hr.payroll.year')}>
                <Input type="number" {...form.register('year')} />
              </FormField>
            </div>
            <FormField label={t('hr.payroll.baseSalary')}>
              <Input type="number" {...form.register('baseSalary')} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('hr.payroll.allowances')}>
                <Input type="number" {...form.register('allowances')} />
              </FormField>
              <FormField label={t('hr.payroll.deductions')}>
                <Input type="number" {...form.register('deductions')} />
              </FormField>
            </div>
            <div className="flex justify-between rounded-lg bg-slate-50 p-3 text-sm font-semibold border border-slate-200">
              <span>{t('hr.payroll.netSalary')}</span>
              <CurrencyText value={netPreview} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
