import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, Loader2, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CurrencyText } from '@/components/shared/CurrencyText';
import { FormField } from '@/components/shared/FormField';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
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
import { inventoryService } from '@/services/inventory.service';
import { productsService, warehousesService } from '@/services/masterData.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { formatDate, formatNumber } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/utils';

export default function InventoryPage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('stocks');
  const [warehouseFilter, setWarehouseFilter] = useState('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [movementType, setMovementType] = useState('ALL');
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  const stockPaging = usePagination();
  const movementPaging = usePagination();

  const warehousesLookup = useQuery({
    queryKey: ['warehouses', 'lookup'],
    queryFn: () => warehousesService.list({ page: 1, limit: 100 }),
  });

  const productsLookup = useQuery({
    queryKey: ['products', 'lookup'],
    queryFn: () => productsService.list({ page: 1, limit: 100 }),
  });

  const stocksQuery = useQuery({
    queryKey: ['inventory', 'stocks', stockPaging.queryParams, warehouseFilter, lowStockOnly],
    queryFn: () =>
      inventoryService.getStocks({
        ...stockPaging.queryParams,
        ...(warehouseFilter !== 'ALL' ? { warehouseId: warehouseFilter } : {}),
        ...(lowStockOnly ? { lowStockOnly: true } : {}),
      }),
  });

  const movementsQuery = useQuery({
    queryKey: ['inventory', 'movements', movementPaging.queryParams, warehouseFilter, movementType],
    queryFn: () =>
      inventoryService.getMovements({
        ...movementPaging.queryParams,
        ...(warehouseFilter !== 'ALL' ? { warehouseId: warehouseFilter } : {}),
        ...(movementType !== 'ALL' ? { type: movementType } : {}),
      }),
  });

  const adjustSchema = useMemo(
    () =>
      z.object({
        warehouseId: z.string().min(1, t('validation.required')),
        productId: z.string().min(1, t('validation.required')),
        type: z.enum(['IN', 'OUT', 'ADJUSTMENT']),
        quantity: z.coerce.number().positive(t('validation.positiveNumber')),
        reference: z.string().optional(),
        reason: z.string().min(1, t('validation.required')),
      }),
    [t]
  );

  const transferSchema = useMemo(
    () =>
      z
        .object({
          fromWarehouseId: z.string().min(1, t('validation.required')),
          toWarehouseId: z.string().min(1, t('validation.required')),
          productId: z.string().min(1, t('validation.required')),
          quantity: z.coerce.number().positive(t('validation.positiveNumber')),
          notes: z.string().optional(),
        })
        .refine((vals) => vals.fromWarehouseId !== vals.toWarehouseId, {
          path: ['toWarehouseId'],
          message: t('inventory.differentWarehouseError'),
        }),
    [t]
  );

  const adjustForm = useForm({
    resolver: zodResolver(adjustSchema),
    defaultValues: {
      warehouseId: '',
      productId: '',
      type: 'IN',
      quantity: 1,
      reference: '',
      reason: '',
    },
  });

  const transferForm = useForm({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      fromWarehouseId: '',
      toWarehouseId: '',
      productId: '',
      quantity: 1,
      notes: '',
    },
  });

  const adjustMutation = useMutation({
    mutationFn: (values) => inventoryService.adjustStock(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(t('common.successSaved'));
      setAdjustOpen(false);
      adjustForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const transferMutation = useMutation({
    mutationFn: (values) => inventoryService.transferStock(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      toast.success(t('common.successSaved'));
      setTransferOpen(false);
      transferForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const warehouses = warehousesLookup.data?.items || [];
  const products = productsLookup.data?.items || [];

  const stockColumns = [
    {
      id: 'sku',
      header: 'SKU',
      cell: ({ row }) => (
        <span className="font-mono text-xs">{row.original.sku || row.original.product?.sku || '-'}</span>
      ),
    },
    {
      id: 'productName',
      header: t('inventory.product'),
      cell: ({ row }) => (
        <span className="font-medium text-slate-900">
          {row.original.productName || row.original.product?.name || '-'}
        </span>
      ),
    },
    {
      id: 'warehouse',
      header: t('inventory.warehouse'),
      cell: ({ row }) => row.original.warehouseName || row.original.warehouse?.name || '-',
    },
    {
      accessorKey: 'onHand',
      header: t('inventory.onHand'),
      cell: ({ row }) => (
        <span className="tabular-nums font-medium">
          {formatNumber(row.original.onHand ?? row.original.quantity ?? 0, language)}
        </span>
      ),
    },
    {
      accessorKey: 'reserved',
      header: t('inventory.reserved'),
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-500">
          {formatNumber(row.original.reserved ?? 0, language)}
        </span>
      ),
    },
    {
      accessorKey: 'available',
      header: t('inventory.available'),
      cell: ({ row }) => {
        const avail =
          row.original.available ??
          (row.original.onHand ?? row.original.quantity ?? 0) - (row.original.reserved ?? 0);
        return <span className="tabular-nums font-semibold">{formatNumber(avail, language)}</span>;
      },
    },
    {
      accessorKey: 'reorderLevel',
      header: t('inventory.reorderLevel'),
      cell: ({ row }) => <span className="tabular-nums">{row.original.reorderLevel ?? 0}</span>,
    },
    {
      accessorKey: 'valuation',
      header: t('inventory.valuation'),
      cell: ({ row }) => <CurrencyText value={row.original.valuation ?? 0} />,
    },
    {
      id: 'status',
      header: t('common.status'),
      cell: ({ row }) => {
        const qty = row.original.onHand ?? row.original.quantity ?? 0;
        const min = row.original.reorderLevel ?? 0;
        const st = qty <= 0 ? 'OUT_OF_STOCK' : qty <= min ? 'LOW_STOCK' : 'ACTIVE';
        return <StatusBadge status={st} />;
      },
    },
  ];

  const movementColumns = [
    {
      accessorKey: 'createdAt',
      header: t('common.date'),
      cell: ({ row }) => formatDate(row.original.date || row.original.createdAt, language, true),
    },
    {
      accessorKey: 'reference',
      header: t('inventory.reference'),
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.reference || '-'}</span>,
    },
    {
      accessorKey: 'type',
      header: t('inventory.movementType'),
      cell: ({ row }) => <StatusBadge status={row.original.type} />,
    },
    {
      id: 'product',
      header: t('inventory.product'),
      cell: ({ row }) => row.original.productName || row.original.product?.name || '-',
    },
    {
      id: 'warehouse',
      header: t('inventory.warehouse'),
      cell: ({ row }) => row.original.warehouseName || row.original.warehouse?.name || '-',
    },
    {
      accessorKey: 'quantity',
      header: t('common.quantity'),
      cell: ({ row }) => {
        const qty = Number(row.original.quantity ?? 0);
        const colorClass = qty < 0 ? 'text-rose-600' : qty > 0 ? 'text-emerald-700' : 'text-slate-700';
        return (
          <span className={`tabular-nums font-semibold ${colorClass}`}>
            {qty > 0 ? '+' : ''}
            {formatNumber(qty, language)}
          </span>
        );
      },
    },
    {
      accessorKey: 'reason',
      header: t('inventory.reason'),
      cell: ({ row }) => row.original.reason || row.original.notes || '-',
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('inventory.title')}
        subtitle={t('inventory.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.INVENTORY_WRITE}>
            <Button variant="outline" onClick={() => setTransferOpen(true)}>
              <ArrowLeftRight className="h-4 w-4" />
              {t('inventory.transferStock')}
            </Button>
            <Button onClick={() => setAdjustOpen(true)}>
              <SlidersHorizontal className="h-4 w-4" />
              {t('inventory.adjustStock')}
            </Button>
          </PermissionGate>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="stocks">{t('inventory.tabs.stocks')}</TabsTrigger>
          <TabsTrigger value="movements">{t('inventory.tabs.movements')}</TabsTrigger>
        </TabsList>

        <TabsContent value="stocks">
          <DataTable
            columns={stockColumns}
            data={stocksQuery.data?.items || []}
            meta={stocksQuery.data?.meta}
            loading={stocksQuery.isLoading}
            error={stocksQuery.error}
            onRetry={() => stocksQuery.refetch()}
            search={stockPaging.search}
            onSearchChange={stockPaging.setSearch}
            onPageChange={stockPaging.setPage}
            onLimitChange={stockPaging.setLimit}
            toolbarExtra={
              <>
                <Select value={warehouseFilter} onValueChange={setWarehouseFilter}>
                  <SelectTrigger className="w-[180px] bg-white">
                    <SelectValue placeholder={t('inventory.allWarehouses')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">{t('inventory.allWarehouses')}</SelectItem>
                    {warehouses.map((wh) => (
                      <SelectItem key={wh.id} value={String(wh.id)}>
                        {wh.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <Switch
                    id="lowStockOnly"
                    checked={lowStockOnly}
                    onCheckedChange={setLowStockOnly}
                  />
                  <Label htmlFor="lowStockOnly" className="text-xs cursor-pointer">
                    {t('inventory.lowStockOnly')}
                  </Label>
                </div>
              </>
            }
          />
        </TabsContent>

        <TabsContent value="movements">
          <DataTable
            columns={movementColumns}
            data={movementsQuery.data?.items || []}
            meta={movementsQuery.data?.meta}
            loading={movementsQuery.isLoading}
            error={movementsQuery.error}
            onRetry={() => movementsQuery.refetch()}
            search={movementPaging.search}
            onSearchChange={movementPaging.setSearch}
            onPageChange={movementPaging.setPage}
            onLimitChange={movementPaging.setLimit}
            toolbarExtra={
              <>
                <Select value={warehouseFilter} onValueChange={setWarehouseFilter}>
                  <SelectTrigger className="w-[170px] bg-white">
                    <SelectValue placeholder={t('inventory.allWarehouses')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">{t('inventory.allWarehouses')}</SelectItem>
                    {warehouses.map((wh) => (
                      <SelectItem key={wh.id} value={String(wh.id)}>
                        {wh.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={movementType} onValueChange={setMovementType}>
                  <SelectTrigger className="w-[150px] bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">{t('common.all')}</SelectItem>
                    <SelectItem value="IN">{t('status.IN')}</SelectItem>
                    <SelectItem value="OUT">{t('status.OUT')}</SelectItem>
                    <SelectItem value="TRANSFER">{t('status.TRANSFER')}</SelectItem>
                    <SelectItem value="ADJUSTMENT">{t('status.ADJUSTMENT')}</SelectItem>
                  </SelectContent>
                </Select>
              </>
            }
          />
        </TabsContent>
      </Tabs>

      {/* Adjustment Modal */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('inventory.adjustStock')}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={adjustForm.handleSubmit((vals) => adjustMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <FormField
              label={t('inventory.warehouse')}
              required
              error={adjustForm.formState.errors.warehouseId?.message}
            >
              <Select
                value={adjustForm.watch('warehouseId') || undefined}
                onValueChange={(val) => adjustForm.setValue('warehouseId', val)}
              >
                <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                <SelectContent>
                  {warehouses.map((wh) => (
                    <SelectItem key={wh.id} value={String(wh.id)}>{wh.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              label={t('inventory.product')}
              required
              error={adjustForm.formState.errors.productId?.message}
            >
              <Select
                value={adjustForm.watch('productId') || undefined}
                onValueChange={(val) => adjustForm.setValue('productId', val)}
              >
                <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.sku} — {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('inventory.movementType')}>
                <Select
                  value={adjustForm.watch('type')}
                  onValueChange={(val) => adjustForm.setValue('type', val)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN">{t('status.IN')}</SelectItem>
                    <SelectItem value="OUT">{t('status.OUT')}</SelectItem>
                    <SelectItem value="ADJUSTMENT">{t('status.ADJUSTMENT')}</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <FormField
                label={t('common.quantity')}
                required
                error={adjustForm.formState.errors.quantity?.message}
              >
                <Input type="number" {...adjustForm.register('quantity')} />
              </FormField>
            </div>
            <FormField label={t('inventory.reference')}>
              <Input {...adjustForm.register('reference')} />
            </FormField>
            <FormField
              label={t('inventory.reason')}
              required
              error={adjustForm.formState.errors.reason?.message}
            >
              <Input {...adjustForm.register('reason')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={adjustMutation.isPending}>
                {adjustMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Transfer Modal */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('inventory.transferStock')}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={transferForm.handleSubmit((vals) => transferMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t('inventory.fromWarehouse')}
                required
                error={transferForm.formState.errors.fromWarehouseId?.message}
              >
                <Select
                  value={transferForm.watch('fromWarehouseId') || undefined}
                  onValueChange={(val) => transferForm.setValue('fromWarehouseId', val)}
                >
                  <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                  <SelectContent>
                    {warehouses.map((wh) => (
                      <SelectItem key={wh.id} value={String(wh.id)}>{wh.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField
                label={t('inventory.toWarehouse')}
                required
                error={transferForm.formState.errors.toWarehouseId?.message}
              >
                <Select
                  value={transferForm.watch('toWarehouseId') || undefined}
                  onValueChange={(val) => transferForm.setValue('toWarehouseId', val)}
                >
                  <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                  <SelectContent>
                    {warehouses.map((wh) => (
                      <SelectItem key={wh.id} value={String(wh.id)}>{wh.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </div>
            <FormField
              label={t('inventory.product')}
              required
              error={transferForm.formState.errors.productId?.message}
            >
              <Select
                value={transferForm.watch('productId') || undefined}
                onValueChange={(val) => transferForm.setValue('productId', val)}
              >
                <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.sku} — {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              label={t('common.quantity')}
              required
              error={transferForm.formState.errors.quantity?.message}
            >
              <Input type="number" {...transferForm.register('quantity')} />
            </FormField>
            <FormField label={t('common.notes')}>
              <Input {...transferForm.register('notes')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTransferOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={transferMutation.isPending}>
                {transferMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
