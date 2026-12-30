import { useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileText, Loader2, Plus, Trash2, Truck, XCircle } from 'lucide-react';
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
import { customersService, productsService } from '@/services/masterData.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/utils';

export default function SalesOrdersPage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const paging = usePagination();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const ordersQuery = useQuery({
    queryKey: ['sales', 'orders', paging.queryParams, statusFilter],
    queryFn: () =>
      salesService.listOrders({
        ...paging.queryParams,
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      }),
  });

  const customersLookup = useQuery({
    queryKey: ['customers', 'lookup'],
    queryFn: () => customersService.list({ page: 1, limit: 100 }),
  });

  const productsLookup = useQuery({
    queryKey: ['products', 'lookup'],
    queryFn: () => productsService.list({ page: 1, limit: 100 }),
  });

  const schema = useMemo(
    () =>
      z.object({
        customerId: z.string().min(1, t('validation.required')),
        orderDate: z.string().min(1, t('validation.required')),
        dueDate: z.string().optional(),
        notes: z.string().optional(),
        items: z
          .array(
            z.object({
              productId: z.string().min(1, t('validation.required')),
              quantity: z.coerce.number().positive(t('validation.positiveNumber')),
              unitPrice: z.coerce.number().min(0, t('validation.nonNegative')),
            })
          )
          .min(1, t('validation.minItems')),
      }),
    [t]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      customerId: '',
      orderDate: new Date().toISOString().slice(0, 10),
      dueDate: '',
      notes: '',
      items: [{ productId: '', quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  const watchedItems = form.watch('items') || [];
  const subtotal = watchedItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
    0
  );
  const tax = subtotal * 0.11;
  const grandTotal = subtotal + tax;

  const createMutation = useMutation({
    mutationFn: (values) =>
      salesService.createOrder({
        customerId: values.customerId,
        orderDate: values.orderDate,
        dueDate: values.dueDate || null,
        notes: values.notes || null,
        items: values.items.map((item) => ({
          productId: item.productId,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales', 'orders'] });
      toast.success(t('common.successSaved'));
      setCreateOpen(false);
      form.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => salesService.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales', 'orders'] });
      toast.success(t('common.successAction'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async (order) => {
      const today = new Date().toISOString().slice(0, 10);
      const due = order.dueDate ? String(order.dueDate).slice(0, 10) : today;
      await salesService.createInvoice({
        salesOrderId: order.id,
        customerId: order.customerId,
        issueDate: today,
        dueDate: due,
        totalAmount: Number(order.totalAmount),
      });
      await salesService.updateOrderStatus(order.id, 'INVOICED');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success(t('common.successAction'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const customers = customersLookup.data?.items || [];
  const products = productsLookup.data?.items || [];

  const columns = [
    {
      accessorKey: 'orderNumber',
      header: t('sales.orders.orderNumber'),
      enableSorting: true,
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium">{row.original.orderNumber}</span>
      ),
    },
    {
      id: 'customer',
      header: t('sales.orders.customer'),
      cell: ({ row }) => row.original.customerName || row.original.customer?.name || '-',
    },
    {
      accessorKey: 'orderDate',
      header: t('sales.orders.orderDate'),
      cell: ({ row }) => formatDate(row.original.orderDate, language),
    },
    {
      accessorKey: 'dueDate',
      header: t('sales.orders.dueDate'),
      cell: ({ row }) => formatDate(row.original.dueDate, language),
    },
    {
      accessorKey: 'totalAmount',
      header: t('common.grandTotal'),
      cell: ({ row }) => (
        <CurrencyText value={row.original.totalAmount ?? row.original.grandTotal} className="font-semibold" />
      ),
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
      cell: ({ row }) => {
        const st = row.original.status;
        return (
          <PermissionGate permission={PERMISSIONS.SALES_APPROVE}>
            <div className="flex justify-end gap-1">
              {st === 'DRAFT' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => statusMutation.mutate({ id: row.original.id, status: 'CONFIRMED' })}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                  {t('sales.orders.confirmOrder')}
                </Button>
              )}
              {st === 'CONFIRMED' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => statusMutation.mutate({ id: row.original.id, status: 'SHIPPED' })}
                >
                  <Truck className="h-3.5 w-3.5 text-emerald-600" />
                  {t('sales.orders.shipOrder')}
                </Button>
              )}
              {(st === 'CONFIRMED' || st === 'SHIPPED') && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={createInvoiceMutation.isPending}
                  onClick={() => createInvoiceMutation.mutate(row.original)}
                >
                  <FileText className="h-3.5 w-3.5 text-indigo-600" />
                  {t('sales.invoices.createInvoice')}
                </Button>
              )}
              {(st === 'DRAFT' || st === 'CONFIRMED') && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => statusMutation.mutate({ id: row.original.id, status: 'CANCELLED' })}
                  title={t('sales.orders.cancelOrder')}
                >
                  <XCircle className="h-4 w-4 text-rose-500" />
                </Button>
              )}
            </div>
          </PermissionGate>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('sales.orders.title')}
        subtitle={t('sales.orders.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.SALES_WRITE}>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              {t('sales.orders.addOrder')}
            </Button>
          </PermissionGate>
        }
      />

      <DataTable
        columns={columns}
        data={ordersQuery.data?.items || []}
        meta={ordersQuery.data?.meta}
        loading={ordersQuery.isLoading}
        error={ordersQuery.error}
        onRetry={() => ordersQuery.refetch()}
        search={paging.search}
        onSearchChange={paging.setSearch}
        onPageChange={paging.setPage}
        onLimitChange={paging.setLimit}
        onSortChange={paging.handleSortChange}
        sortBy={paging.sortBy}
        toolbarExtra={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('common.all')}</SelectItem>
              <SelectItem value="DRAFT">{t('status.DRAFT')}</SelectItem>
              <SelectItem value="CONFIRMED">{t('status.CONFIRMED')}</SelectItem>
              <SelectItem value="SHIPPED">{t('status.SHIPPED')}</SelectItem>
              <SelectItem value="INVOICED">{t('status.INVOICED')}</SelectItem>
              <SelectItem value="CANCELLED">{t('status.CANCELLED')}</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('sales.orders.addOrder')}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label={t('sales.orders.customer')}
                required
                error={form.formState.errors.customerId?.message}
              >
                <Select
                  value={form.watch('customerId') || undefined}
                  onValueChange={(val) => form.setValue('customerId', val)}
                >
                  <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label={t('sales.orders.orderDate')} required>
                <Input type="date" {...form.register('orderDate')} />
              </FormField>
              <FormField label={t('sales.orders.dueDate')}>
                <Input type="date" {...form.register('dueDate')} />
              </FormField>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-700">{t('sales.orders.items')}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ productId: '', quantity: 1, unitPrice: 0 })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t('sales.orders.addItem')}
                </Button>
              </div>
              <div className="space-y-2 rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                {fields.map((field, index) => (
                  <div key={field.id} className="grid gap-2 sm:grid-cols-12 items-end">
                    <div className="sm:col-span-5">
                      <Select
                        value={form.watch(`items.${index}.productId`) || undefined}
                        onValueChange={(val) => {
                          form.setValue(`items.${index}.productId`, val);
                          const prod = products.find((p) => String(p.id) === val);
                          if (prod?.sellingPrice != null) {
                            form.setValue(`items.${index}.unitPrice`, prod.sellingPrice);
                          }
                        }}
                      >
                        <SelectTrigger><SelectValue placeholder={t('inventory.product')} /></SelectTrigger>
                        <SelectContent>
                          {products.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.sku} — {p.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        placeholder={t('common.quantity')}
                        {...form.register(`items.${index}.quantity`)}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        placeholder={t('common.unitPrice')}
                        {...form.register(`items.${index}.unitPrice`)}
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={fields.length <= 1}
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-end gap-1 rounded-lg bg-slate-50 p-3 text-sm">
              <div className="flex w-60 justify-between">
                <span className="text-slate-500">{t('common.subtotal')}</span>
                <CurrencyText value={subtotal} />
              </div>
              <div className="flex w-60 justify-between">
                <span className="text-slate-500">{t('common.tax')}</span>
                <CurrencyText value={tax} />
              </div>
              <div className="flex w-60 justify-between border-t border-slate-200 pt-1 font-semibold text-slate-900">
                <span>{t('common.grandTotal')}</span>
                <CurrencyText value={grandTotal} />
              </div>
            </div>

            <FormField label={t('common.notes')}>
              <Input {...form.register('notes')} />
            </FormField>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t('common.cancel')}
              </Button>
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
