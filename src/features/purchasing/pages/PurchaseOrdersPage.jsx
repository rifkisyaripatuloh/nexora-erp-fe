import { useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileText, Loader2, PackageCheck, Plus, Trash2, XCircle } from 'lucide-react';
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
import { purchasingService } from '@/services/purchasing.service';
import {
  productsService,
  suppliersService,
  warehousesService,
} from '@/services/masterData.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/utils';

export default function PurchaseOrdersPage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const paging = usePagination();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const ordersQuery = useQuery({
    queryKey: ['purchasing', 'orders', paging.queryParams, statusFilter],
    queryFn: () =>
      purchasingService.listOrders({
        ...paging.queryParams,
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      }),
  });

  const suppliersLookup = useQuery({
    queryKey: ['suppliers', 'lookup'],
    queryFn: () => suppliersService.list({ page: 1, limit: 100 }),
  });

  const warehousesLookup = useQuery({
    queryKey: ['warehouses', 'lookup'],
    queryFn: () => warehousesService.list({ page: 1, limit: 100 }),
  });

  const productsLookup = useQuery({
    queryKey: ['products', 'lookup'],
    queryFn: () => productsService.list({ page: 1, limit: 100 }),
  });

  const schema = useMemo(
    () =>
      z.object({
        supplierId: z.string().min(1, t('validation.required')),
        warehouseId: z.string().min(1, t('validation.required')),
        expectedDate: z.string().optional(),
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
      supplierId: '',
      warehouseId: '',
      expectedDate: '',
      notes: '',
      items: [{ productId: '', quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  const watchedItems = form.watch('items') || [];
  const totalAmount = watchedItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
    0
  );

  const createMutation = useMutation({
    mutationFn: (values) =>
      purchasingService.createOrder({
        supplierId: values.supplierId,
        warehouseId: values.warehouseId,
        expectedDate: values.expectedDate || null,
        notes: values.notes || null,
        items: values.items.map((item) => ({
          productId: item.productId,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchasing', 'orders'] });
      toast.success(t('common.successSaved'));
      setCreateOpen(false);
      form.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => purchasingService.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchasing', 'orders'] });
      toast.success(t('common.successAction'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const receiveMutation = useMutation({
    mutationFn: (po) =>
      purchasingService.createReceipt({
        purchaseOrderId: po.id,
        receivedDate: new Date().toISOString().slice(0, 10),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchasing'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(t('common.successAction'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const createBillMutation = useMutation({
    mutationFn: (po) => {
      const due = po.expectedDate
        ? String(po.expectedDate).slice(0, 10)
        : new Date().toISOString().slice(0, 10);
      return purchasingService.createBill({
        purchaseOrderId: po.id,
        supplierId: po.supplierId,
        dueDate: due,
        totalAmount: Number(po.totalAmount),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchasing', 'bills'] });
      toast.success(t('common.successAction'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const suppliers = suppliersLookup.data?.items || [];
  const warehouses = warehousesLookup.data?.items || [];
  const products = productsLookup.data?.items || [];

  const columns = [
    {
      accessorKey: 'poNumber',
      header: t('purchasing.orders.poNumber'),
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium">
          {row.original.poNumber || row.original.orderNumber}
        </span>
      ),
    },
    {
      id: 'supplier',
      header: t('purchasing.orders.supplier'),
      cell: ({ row }) => row.original.supplierName || row.original.supplier?.name || '-',
    },
    {
      id: 'warehouse',
      header: t('purchasing.orders.warehouse'),
      cell: ({ row }) => row.original.warehouseName || row.original.warehouse?.name || '-',
    },
    {
      accessorKey: 'expectedDate',
      header: t('purchasing.orders.expectedDate'),
      cell: ({ row }) => formatDate(row.original.expectedDate, language),
    },
    {
      accessorKey: 'totalAmount',
      header: t('common.grandTotal'),
      cell: ({ row }) => <CurrencyText value={row.original.totalAmount} className="font-semibold" />,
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
          <PermissionGate permission={PERMISSIONS.PURCHASING_APPROVE}>
            <div className="flex justify-end gap-1">
              {st === 'DRAFT' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => statusMutation.mutate({ id: row.original.id, status: 'APPROVED' })}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  {t('purchasing.orders.approvePo')}
                </Button>
              )}
              {st === 'APPROVED' && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={receiveMutation.isPending}
                  onClick={() => receiveMutation.mutate(row.original)}
                >
                  <PackageCheck className="h-3.5 w-3.5 text-blue-600" />
                  {t('purchasing.orders.receiveGoods')}
                </Button>
              )}
              {(st === 'APPROVED' || st === 'RECEIVED') && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={createBillMutation.isPending}
                  onClick={() => createBillMutation.mutate(row.original)}
                >
                  <FileText className="h-3.5 w-3.5 text-indigo-600" />
                  {t('purchasing.bills.createBill')}
                </Button>
              )}
              {(st === 'DRAFT' || st === 'APPROVED') && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => statusMutation.mutate({ id: row.original.id, status: 'CANCELLED' })}
                  title={t('purchasing.orders.cancelPo')}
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
        title={t('purchasing.orders.title')}
        subtitle={t('purchasing.orders.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.PURCHASING_WRITE}>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              {t('purchasing.orders.addOrder')}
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
        toolbarExtra={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('common.all')}</SelectItem>
              <SelectItem value="DRAFT">{t('status.DRAFT')}</SelectItem>
              <SelectItem value="APPROVED">{t('status.APPROVED')}</SelectItem>
              <SelectItem value="RECEIVED">{t('status.RECEIVED')}</SelectItem>
              <SelectItem value="CANCELLED">{t('status.CANCELLED')}</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('purchasing.orders.addOrder')}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label={t('purchasing.orders.supplier')}
                required
                error={form.formState.errors.supplierId?.message}
              >
                <Select
                  value={form.watch('supplierId') || undefined}
                  onValueChange={(val) => form.setValue('supplierId', val)}
                >
                  <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField
                label={t('purchasing.orders.warehouse')}
                required
                error={form.formState.errors.warehouseId?.message}
              >
                <Select
                  value={form.watch('warehouseId') || undefined}
                  onValueChange={(val) => form.setValue('warehouseId', val)}
                >
                  <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                  <SelectContent>
                    {warehouses.map((w) => (
                      <SelectItem key={w.id} value={String(w.id)}>{w.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label={t('purchasing.orders.expectedDate')}>
                <Input type="date" {...form.register('expectedDate')} />
              </FormField>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-700">{t('purchasing.orders.items')}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ productId: '', quantity: 1, unitPrice: 0 })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t('purchasing.orders.addItem')}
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
                          if (prod?.costPrice != null) {
                            form.setValue(`items.${index}.unitPrice`, prod.costPrice);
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
                      <Input type="number" placeholder={t('common.quantity')} {...form.register(`items.${index}.quantity`)} />
                    </div>
                    <div className="sm:col-span-3">
                      <Input type="number" placeholder={t('common.unitPrice')} {...form.register(`items.${index}.unitPrice`)} />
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

            <div className="flex justify-end rounded-lg bg-slate-50 p-3 text-sm font-semibold">
              <span className="mr-4 text-slate-500">{t('common.grandTotal')}:</span>
              <CurrencyText value={totalAmount} />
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
