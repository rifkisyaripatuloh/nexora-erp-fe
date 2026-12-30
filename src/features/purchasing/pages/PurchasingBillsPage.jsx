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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { purchasingService } from '@/services/purchasing.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/utils';

export default function PurchasingBillsPage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('receipts');
  const receiptPaging = usePagination();
  const billPaging = usePagination();
  const [payModal, setPayModal] = useState({ open: false, bill: null });

  const receiptsQuery = useQuery({
    queryKey: ['purchasing', 'receipts', receiptPaging.queryParams],
    queryFn: () => purchasingService.listReceipts(receiptPaging.queryParams),
  });

  const billsQuery = useQuery({
    queryKey: ['purchasing', 'bills', billPaging.queryParams],
    queryFn: () => purchasingService.listBills(billPaging.queryParams),
  });

  const paySchema = useMemo(
    () =>
      z.object({
        amount: z.coerce.number().positive(t('validation.positiveNumber')),
        paymentDate: z.string().min(1, t('validation.required')),
        paymentMethod: z.enum(['BANK_TRANSFER', 'CASH', 'GIRO']),
        reference: z.string().optional(),
      }),
    [t]
  );

  const payForm = useForm({
    resolver: zodResolver(paySchema),
    defaultValues: {
      amount: 0,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'BANK_TRANSFER',
      reference: '',
    },
  });

  const payMutation = useMutation({
    mutationFn: ({ id, values }) => purchasingService.payBill(id, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchasing', 'bills'] });
      toast.success(t('common.successAction'));
      setPayModal({ open: false, bill: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openPay = (bill) => {
    const due = Number(bill.balanceDue ?? (bill.totalAmount ?? 0) - (bill.paidAmount ?? 0));
    payForm.reset({
      amount: Math.max(0, due),
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'BANK_TRANSFER',
      reference: '',
    });
    setPayModal({ open: true, bill });
  };

  const receiptColumns = [
    {
      accessorKey: 'grnNumber',
      header: t('purchasing.bills.grnNumber'),
      cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.grnNumber}</span>,
    },
    {
      accessorKey: 'poNumber',
      header: t('purchasing.orders.poNumber'),
      cell: ({ row }) => row.original.poNumber || row.original.purchaseOrder?.poNumber || '-',
    },
    {
      id: 'supplier',
      header: t('purchasing.bills.supplier'),
      cell: ({ row }) => row.original.supplierName || row.original.supplier?.name || '-',
    },
    {
      id: 'warehouse',
      header: t('inventory.warehouse'),
      cell: ({ row }) => row.original.warehouseName || row.original.warehouse?.name || '-',
    },
    {
      accessorKey: 'receivedDate',
      header: t('purchasing.bills.receivedDate'),
      cell: ({ row }) => formatDate(row.original.receivedDate, language),
    },
    {
      accessorKey: 'status',
      header: t('common.status'),
      cell: ({ row }) => <StatusBadge status={row.original.status || 'RECEIVED'} />,
    },
  ];

  const billColumns = [
    {
      accessorKey: 'billNumber',
      header: t('purchasing.bills.billNumber'),
      cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.billNumber}</span>,
    },
    {
      id: 'supplier',
      header: t('purchasing.bills.supplier'),
      cell: ({ row }) => row.original.supplierName || row.original.supplier?.name || '-',
    },
    {
      accessorKey: 'dueDate',
      header: t('purchasing.bills.dueDate'),
      cell: ({ row }) => formatDate(row.original.dueDate, language),
    },
    {
      accessorKey: 'totalAmount',
      header: t('common.total'),
      cell: ({ row }) => <CurrencyText value={row.original.totalAmount} />,
    },
    {
      accessorKey: 'paidAmount',
      header: t('purchasing.bills.paidAmount'),
      cell: ({ row }) => <CurrencyText value={row.original.paidAmount ?? 0} className="text-emerald-700" />,
    },
    {
      id: 'balanceDue',
      header: t('purchasing.bills.balanceDue'),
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
        <PermissionGate permission={PERMISSIONS.PURCHASING_WRITE}>
          {row.original.status !== 'PAID' && row.original.status !== 'CANCELLED' && (
            <Button size="sm" variant="outline" onClick={() => openPay(row.original)}>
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
        title={t('purchasing.bills.title')}
        subtitle={t('purchasing.bills.subtitle')}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="receipts">{t('purchasing.bills.tabs.receipts')}</TabsTrigger>
          <TabsTrigger value="bills">{t('purchasing.bills.tabs.bills')}</TabsTrigger>
        </TabsList>

        <TabsContent value="receipts">
          <DataTable
            columns={receiptColumns}
            data={receiptsQuery.data?.items || []}
            meta={receiptsQuery.data?.meta}
            loading={receiptsQuery.isLoading}
            error={receiptsQuery.error}
            onRetry={() => receiptsQuery.refetch()}
            search={receiptPaging.search}
            onSearchChange={receiptPaging.setSearch}
            onPageChange={receiptPaging.setPage}
            onLimitChange={receiptPaging.setLimit}
          />
        </TabsContent>

        <TabsContent value="bills">
          <DataTable
            columns={billColumns}
            data={billsQuery.data?.items || []}
            meta={billsQuery.data?.meta}
            loading={billsQuery.isLoading}
            error={billsQuery.error}
            onRetry={() => billsQuery.refetch()}
            search={billPaging.search}
            onSearchChange={billPaging.setSearch}
            onPageChange={billPaging.setPage}
            onLimitChange={billPaging.setLimit}
          />
        </TabsContent>
      </Tabs>

      <Dialog
        open={payModal.open}
        onOpenChange={(open) => setPayModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('purchasing.bills.payBillTitle')} — {payModal.bill?.billNumber}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={payForm.handleSubmit((values) =>
              payMutation.mutate({ id: payModal.bill.id, values })
            )}
            className="space-y-4"
            noValidate
          >
            <FormField label={t('sales.invoices.paymentAmount')} required error={payForm.formState.errors.amount?.message}>
              <Input type="number" {...payForm.register('amount')} />
            </FormField>
            <FormField label={t('sales.invoices.paymentDate')} required>
              <Input type="date" {...payForm.register('paymentDate')} />
            </FormField>
            <FormField label={t('sales.invoices.paymentMethod')}>
              <Select
                value={payForm.watch('paymentMethod')}
                onValueChange={(val) => payForm.setValue('paymentMethod', val)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  <SelectItem value="CASH">Cash / Tunai</SelectItem>
                  <SelectItem value="GIRO">Giro / Cek</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('inventory.reference')}>
              <Input {...payForm.register('reference')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayModal({ open: false, bill: null })}>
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
