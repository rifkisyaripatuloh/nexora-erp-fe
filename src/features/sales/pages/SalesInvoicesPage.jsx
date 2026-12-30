import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Loader2 } from 'lucide-react';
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
import { salesService } from '@/services/sales.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/utils';

export default function SalesInvoicesPage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const paging = usePagination();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentModal, setPaymentModal] = useState({ open: false, invoice: null });

  const invoicesQuery = useQuery({
    queryKey: ['sales', 'invoices', paging.queryParams, statusFilter],
    queryFn: () =>
      salesService.listInvoices({
        ...paging.queryParams,
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      }),
  });

  const paymentSchema = useMemo(
    () =>
      z.object({
        amount: z.coerce.number().positive(t('validation.positiveNumber')),
        paymentDate: z.string().min(1, t('validation.required')),
        paymentMethod: z.enum(['BANK_TRANSFER', 'CASH', 'CARD', 'GIRO']),
        reference: z.string().optional(),
      }),
    [t]
  );

  const form = useForm({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: 0,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'BANK_TRANSFER',
      reference: '',
    },
  });

  const payMutation = useMutation({
    mutationFn: ({ id, values }) => salesService.recordInvoicePayment(id, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales', 'invoices'] });
      toast.success(t('common.successAction'));
      setPaymentModal({ open: false, invoice: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openPayment = (invoice) => {
    const due = Number(invoice.balanceDue ?? (invoice.totalAmount ?? 0) - (invoice.paidAmount ?? 0));
    form.reset({
      amount: Math.max(0, due),
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'BANK_TRANSFER',
      reference: '',
    });
    setPaymentModal({ open: true, invoice });
  };

  const columns = [
    {
      accessorKey: 'invoiceNumber',
      header: t('sales.invoices.invoiceNumber'),
      cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.invoiceNumber}</span>,
    },
    {
      accessorKey: 'orderNumber',
      header: t('sales.invoices.orderRef'),
      cell: ({ row }) => row.original.orderNumber || row.original.order?.orderNumber || '-',
    },
    {
      id: 'customer',
      header: t('sales.invoices.customer'),
      cell: ({ row }) => row.original.customerName || row.original.customer?.name || '-',
    },
    {
      accessorKey: 'issueDate',
      header: t('sales.invoices.issueDate'),
      cell: ({ row }) => formatDate(row.original.issueDate, language),
    },
    {
      accessorKey: 'dueDate',
      header: t('sales.invoices.dueDate'),
      cell: ({ row }) => formatDate(row.original.dueDate, language),
    },
    {
      accessorKey: 'totalAmount',
      header: t('common.total'),
      cell: ({ row }) => <CurrencyText value={row.original.totalAmount} />,
    },
    {
      accessorKey: 'paidAmount',
      header: t('sales.invoices.paidAmount'),
      cell: ({ row }) => <CurrencyText value={row.original.paidAmount ?? 0} className="text-emerald-700" />,
    },
    {
      id: 'balanceDue',
      header: t('sales.invoices.balanceDue'),
      cell: ({ row }) => {
        const due =
          row.original.balanceDue ??
          (row.original.totalAmount ?? 0) - (row.original.paidAmount ?? 0);
        return <CurrencyText value={due} className="font-semibold" />;
      },
    },
    {
      accessorKey: 'status',
      header: t('common.status'),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <PermissionGate permission={PERMISSIONS.SALES_WRITE}>
          {row.original.status !== 'PAID' && row.original.status !== 'CANCELLED' && (
            <Button size="sm" variant="outline" onClick={() => openPayment(row.original)}>
              <CreditCard className="h-3.5 w-3.5" />
              {t('common.recordPayment')}
            </Button>
          )}
        </PermissionGate>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('sales.invoices.title')}
        subtitle={t('sales.invoices.subtitle')}
      />

      <DataTable
        columns={columns}
        data={invoicesQuery.data?.items || []}
        meta={invoicesQuery.data?.meta}
        loading={invoicesQuery.isLoading}
        error={invoicesQuery.error}
        onRetry={() => invoicesQuery.refetch()}
        search={paging.search}
        onSearchChange={paging.setSearch}
        onPageChange={paging.setPage}
        onLimitChange={paging.setLimit}
        toolbarExtra={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('common.all')}</SelectItem>
              <SelectItem value="UNPAID">{t('status.UNPAID')}</SelectItem>
              <SelectItem value="PARTIAL">{t('status.PARTIAL')}</SelectItem>
              <SelectItem value="PAID">{t('status.PAID')}</SelectItem>
              <SelectItem value="OVERDUE">{t('status.OVERDUE')}</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <Dialog
        open={paymentModal.open}
        onOpenChange={(open) => setPaymentModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('sales.invoices.recordPaymentTitle')} — {paymentModal.invoice?.invoiceNumber}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit((values) =>
              payMutation.mutate({ id: paymentModal.invoice.id, values })
            )}
            className="space-y-4"
            noValidate
          >
            <FormField
              label={t('sales.invoices.paymentAmount')}
              required
              error={form.formState.errors.amount?.message}
            >
              <Input type="number" {...form.register('amount')} />
            </FormField>
            <FormField label={t('sales.invoices.paymentDate')} required>
              <Input type="date" {...form.register('paymentDate')} />
            </FormField>
            <FormField label={t('sales.invoices.paymentMethod')}>
              <Select
                value={form.watch('paymentMethod')}
                onValueChange={(val) => form.setValue('paymentMethod', val)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  <SelectItem value="CASH">Cash / Tunai</SelectItem>
                  <SelectItem value="CARD">Card / Kartu</SelectItem>
                  <SelectItem value="GIRO">Giro / Cek</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('inventory.reference')}>
              <Input {...form.register('reference')} />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPaymentModal({ open: false, invoice: null })}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={payMutation.isPending}>
                {payMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
