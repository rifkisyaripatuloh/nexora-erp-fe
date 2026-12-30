import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CurrencyText } from '@/components/shared/CurrencyText';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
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
import {
  categoriesService,
  productsService,
  unitsService,
} from '@/services/masterData.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

export default function ProductsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('products');

  const productPaging = usePagination();
  const categoryPaging = usePagination();
  const unitPaging = usePagination();

  const [productModal, setProductModal] = useState({ open: false, item: null });
  const [categoryModal, setCategoryModal] = useState({ open: false, item: null });
  const [unitModal, setUnitModal] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const productsQuery = useQuery({
    queryKey: ['products', productPaging.queryParams],
    queryFn: () => productsService.list(productPaging.queryParams),
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories', categoryPaging.queryParams],
    queryFn: () => categoriesService.list(categoryPaging.queryParams),
  });

  const unitsQuery = useQuery({
    queryKey: ['units', unitPaging.queryParams],
    queryFn: () => unitsService.list(unitPaging.queryParams),
  });

  const categoriesLookup = useQuery({
    queryKey: ['categories', 'lookup'],
    queryFn: () => categoriesService.list({ page: 1, limit: 100 }),
  });

  const unitsLookup = useQuery({
    queryKey: ['units', 'lookup'],
    queryFn: () => unitsService.list({ page: 1, limit: 100 }),
  });

  const productSchema = useMemo(
    () =>
      z.object({
        sku: z.string().min(1, t('validation.required')),
        name: z.string().min(1, t('validation.required')),
        categoryId: z.string().min(1, t('validation.required')),
        unitId: z.string().min(1, t('validation.required')),
        costPrice: z.coerce.number().min(0, t('validation.nonNegative')),
        sellingPrice: z.coerce.number().min(0, t('validation.nonNegative')),
        reorderLevel: z.coerce.number().min(0, t('validation.nonNegative')),
        status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
      }),
    [t]
  );

  const simpleSchema = useMemo(
    () =>
      z.object({
        code: z.string().min(1, t('validation.required')),
        name: z.string().min(1, t('validation.required')),
        description: z.string().optional(),
      }),
    [t]
  );

  const productForm = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: '',
      name: '',
      categoryId: '',
      unitId: '',
      costPrice: 0,
      sellingPrice: 0,
      reorderLevel: 10,
      status: 'ACTIVE',
    },
  });

  const categoryForm = useForm({
    resolver: zodResolver(simpleSchema),
    defaultValues: { code: '', name: '', description: '' },
  });

  const unitForm = useForm({
    resolver: zodResolver(simpleSchema),
    defaultValues: { code: '', name: '', description: '' },
  });

  const saveProductMutation = useMutation({
    mutationFn: (values) =>
      productModal.item
        ? productsService.update(productModal.item.id, values)
        : productsService.create(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(
        productModal.item ? t('common.successUpdated') : t('common.successSaved')
      );
      setProductModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveCategoryMutation = useMutation({
    mutationFn: (values) =>
      categoryModal.item
        ? categoriesService.update(categoryModal.item.id, values)
        : categoriesService.create(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success(
        categoryModal.item ? t('common.successUpdated') : t('common.successSaved')
      );
      setCategoryModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveUnitMutation = useMutation({
    mutationFn: (values) =>
      unitModal.item
        ? unitsService.update(unitModal.item.id, values)
        : unitsService.create(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units'] });
      toast.success(
        unitModal.item ? t('common.successUpdated') : t('common.successSaved')
      );
      setUnitModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ type, id }) => {
      if (type === 'category') return categoriesService.remove(id);
      if (type === 'unit') return unitsService.remove(id);
      return productsService.remove(id);
    },
    onSuccess: (_, variables) => {
      const key =
        variables.type === 'category'
          ? 'categories'
          : variables.type === 'unit'
            ? 'units'
            : 'products';
      queryClient.invalidateQueries({ queryKey: [key] });
      toast.success(t('common.successDeleted'));
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openProductModal = (item = null) => {
    productForm.reset({
      sku: item?.sku || '',
      name: item?.name || '',
      categoryId: item?.categoryId ? String(item.categoryId) : '',
      unitId: item?.unitId ? String(item.unitId) : '',
      costPrice: item?.costPrice ?? 0,
      sellingPrice: item?.sellingPrice ?? 0,
      reorderLevel: item?.reorderLevel ?? 10,
      status: item?.status || 'ACTIVE',
    });
    setProductModal({ open: true, item });
  };

  const openCategoryModal = (item = null) => {
    categoryForm.reset({
      code: item?.code || '',
      name: item?.name || '',
      description: item?.description || '',
    });
    setCategoryModal({ open: true, item });
  };

  const openUnitModal = (item = null) => {
    unitForm.reset({
      code: item?.code || item?.symbol || '',
      name: item?.name || '',
      description: item?.description || '',
    });
    setUnitModal({ open: true, item });
  };

  const productColumns = [
    {
      accessorKey: 'sku',
      header: t('master.products.sku'),
      enableSorting: true,
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium text-slate-700">
          {row.original.sku}
        </span>
      ),
    },
    {
      accessorKey: 'name',
      header: t('master.products.name'),
      enableSorting: true,
      cell: ({ row }) => (
        <span className="font-medium text-slate-900">{row.original.name}</span>
      ),
    },
    {
      id: 'category',
      header: t('master.products.category'),
      cell: ({ row }) => row.original.category?.name || row.original.categoryName || '-',
    },
    {
      id: 'unit',
      header: t('master.products.unit'),
      cell: ({ row }) => row.original.unit?.name || row.original.unitName || '-',
    },
    {
      accessorKey: 'costPrice',
      header: t('master.products.costPrice'),
      cell: ({ row }) => <CurrencyText value={row.original.costPrice} />,
    },
    {
      accessorKey: 'sellingPrice',
      header: t('master.products.sellingPrice'),
      cell: ({ row }) => (
        <CurrencyText value={row.original.sellingPrice} className="font-medium" />
      ),
    },
    {
      accessorKey: 'totalStock',
      header: t('master.products.currentStock'),
      cell: ({ row }) => (
        <span className="tabular-nums font-medium">
          {row.original.totalStock ?? row.original.stock ?? 0}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: t('common.status'),
      cell: ({ row }) => <StatusBadge status={row.original.status || 'ACTIVE'} />,
    },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <PermissionGate permission={PERMISSIONS.MASTER_WRITE}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => openProductModal(row.original)}
              aria-label={t('common.edit')}
            >
              <Pencil className="h-4 w-4 text-slate-500" />
            </Button>
          </PermissionGate>
          <PermissionGate permission={PERMISSIONS.MASTER_DELETE}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setDeleteTarget({
                  type: 'product',
                  id: row.original.id,
                  name: row.original.name,
                })
              }
              aria-label={t('common.delete')}
            >
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </PermissionGate>
        </div>
      ),
    },
  ];

  const categoryColumns = [
    { accessorKey: 'code', header: t('common.code'), enableSorting: true },
    { accessorKey: 'name', header: t('common.name'), enableSorting: true },
    { accessorKey: 'description', header: t('common.description') },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <PermissionGate permission={PERMISSIONS.MASTER_WRITE}>
            <Button variant="ghost" size="icon" onClick={() => openCategoryModal(row.original)}>
              <Pencil className="h-4 w-4 text-slate-500" />
            </Button>
          </PermissionGate>
          <PermissionGate permission={PERMISSIONS.MASTER_DELETE}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setDeleteTarget({
                  type: 'category',
                  id: row.original.id,
                  name: row.original.name,
                })
              }
            >
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </PermissionGate>
        </div>
      ),
    },
  ];

  const unitColumns = [
    { accessorKey: 'code', header: t('master.products.symbol'), enableSorting: true },
    { accessorKey: 'name', header: t('common.name'), enableSorting: true },
    { accessorKey: 'description', header: t('common.description') },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <PermissionGate permission={PERMISSIONS.MASTER_WRITE}>
            <Button variant="ghost" size="icon" onClick={() => openUnitModal(row.original)}>
              <Pencil className="h-4 w-4 text-slate-500" />
            </Button>
          </PermissionGate>
          <PermissionGate permission={PERMISSIONS.MASTER_DELETE}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setDeleteTarget({
                  type: 'unit',
                  id: row.original.id,
                  name: row.original.name,
                })
              }
            >
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </PermissionGate>
        </div>
      ),
    },
  ];

  const categoryOptions = categoriesLookup.data?.items || [];
  const unitOptions = unitsLookup.data?.items || [];

  return (
    <div>
      <PageHeader
        title={t('master.products.title')}
        subtitle={t('master.products.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.MASTER_WRITE}>
            {activeTab === 'products' && (
              <Button onClick={() => openProductModal()}>
                <Plus className="h-4 w-4" />
                {t('master.products.addProduct')}
              </Button>
            )}
            {activeTab === 'categories' && (
              <Button onClick={() => openCategoryModal()}>
                <Plus className="h-4 w-4" />
                {t('master.products.addCategory')}
              </Button>
            )}
            {activeTab === 'units' && (
              <Button onClick={() => openUnitModal()}>
                <Plus className="h-4 w-4" />
                {t('master.products.addUnit')}
              </Button>
            )}
          </PermissionGate>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="products">{t('master.products.tabs.products')}</TabsTrigger>
          <TabsTrigger value="categories">{t('master.products.tabs.categories')}</TabsTrigger>
          <TabsTrigger value="units">{t('master.products.tabs.units')}</TabsTrigger>
        </TabsList>

        <TabsContent value="products">
          <DataTable
            columns={productColumns}
            data={productsQuery.data?.items || []}
            meta={productsQuery.data?.meta}
            loading={productsQuery.isLoading}
            error={productsQuery.error}
            onRetry={() => productsQuery.refetch()}
            search={productPaging.search}
            onSearchChange={productPaging.setSearch}
            onPageChange={productPaging.setPage}
            onLimitChange={productPaging.setLimit}
            onSortChange={productPaging.handleSortChange}
            sortBy={productPaging.sortBy}
          />
        </TabsContent>

        <TabsContent value="categories">
          <DataTable
            columns={categoryColumns}
            data={categoriesQuery.data?.items || []}
            meta={categoriesQuery.data?.meta}
            loading={categoriesQuery.isLoading}
            error={categoriesQuery.error}
            onRetry={() => categoriesQuery.refetch()}
            search={categoryPaging.search}
            onSearchChange={categoryPaging.setSearch}
            onPageChange={categoryPaging.setPage}
            onLimitChange={categoryPaging.setLimit}
            onSortChange={categoryPaging.handleSortChange}
            sortBy={categoryPaging.sortBy}
          />
        </TabsContent>

        <TabsContent value="units">
          <DataTable
            columns={unitColumns}
            data={unitsQuery.data?.items || []}
            meta={unitsQuery.data?.meta}
            loading={unitsQuery.isLoading}
            error={unitsQuery.error}
            onRetry={() => unitsQuery.refetch()}
            search={unitPaging.search}
            onSearchChange={unitPaging.setSearch}
            onPageChange={unitPaging.setPage}
            onLimitChange={unitPaging.setLimit}
            onSortChange={unitPaging.handleSortChange}
            sortBy={unitPaging.sortBy}
          />
        </TabsContent>
      </Tabs>

      {/* Product Modal */}
      <Dialog
        open={productModal.open}
        onOpenChange={(open) => setProductModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {productModal.item
                ? t('master.products.editProduct')
                : t('master.products.addProduct')}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={productForm.handleSubmit((vals) => saveProductMutation.mutate(vals))}
            className="grid gap-4 sm:grid-cols-2"
            noValidate
          >
            <FormField
              label={t('master.products.sku')}
              required
              error={productForm.formState.errors.sku?.message}
            >
              <Input {...productForm.register('sku')} />
            </FormField>
            <FormField
              label={t('master.products.name')}
              required
              error={productForm.formState.errors.name?.message}
            >
              <Input {...productForm.register('name')} />
            </FormField>
            <FormField
              label={t('master.products.category')}
              required
              error={productForm.formState.errors.categoryId?.message}
            >
              <Select
                value={productForm.watch('categoryId') || undefined}
                onValueChange={(val) => productForm.setValue('categoryId', val, { shouldValidate: true })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('common.selectOption')} />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map((cat) => (
                    <SelectItem key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              label={t('master.products.unit')}
              required
              error={productForm.formState.errors.unitId?.message}
            >
              <Select
                value={productForm.watch('unitId') || undefined}
                onValueChange={(val) => productForm.setValue('unitId', val, { shouldValidate: true })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('common.selectOption')} />
                </SelectTrigger>
                <SelectContent>
                  {unitOptions.map((unit) => (
                    <SelectItem key={unit.id} value={String(unit.id)}>
                      {unit.name} ({unit.code || unit.symbol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              label={t('master.products.costPrice')}
              error={productForm.formState.errors.costPrice?.message}
            >
              <Input type="number" {...productForm.register('costPrice')} />
            </FormField>
            <FormField
              label={t('master.products.sellingPrice')}
              error={productForm.formState.errors.sellingPrice?.message}
            >
              <Input type="number" {...productForm.register('sellingPrice')} />
            </FormField>
            <FormField
              label={t('master.products.reorderLevel')}
              error={productForm.formState.errors.reorderLevel?.message}
            >
              <Input type="number" {...productForm.register('reorderLevel')} />
            </FormField>
            <FormField label={t('common.status')}>
              <Select
                value={productForm.watch('status')}
                onValueChange={(val) => productForm.setValue('status', val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{t('common.active')}</SelectItem>
                  <SelectItem value="INACTIVE">{t('common.inactive')}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <DialogFooter className="sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setProductModal({ open: false, item: null })}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saveProductMutation.isPending}>
                {saveProductMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Category Modal */}
      <Dialog
        open={categoryModal.open}
        onOpenChange={(open) => setCategoryModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {categoryModal.item
                ? t('master.products.editCategory')
                : t('master.products.addCategory')}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={categoryForm.handleSubmit((vals) => saveCategoryMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <FormField
              label={t('common.code')}
              required
              error={categoryForm.formState.errors.code?.message}
            >
              <Input {...categoryForm.register('code')} />
            </FormField>
            <FormField
              label={t('common.name')}
              required
              error={categoryForm.formState.errors.name?.message}
            >
              <Input {...categoryForm.register('name')} />
            </FormField>
            <FormField label={t('common.description')}>
              <Input {...categoryForm.register('description')} />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCategoryModal({ open: false, item: null })}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saveCategoryMutation.isPending}>
                {saveCategoryMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Unit Modal */}
      <Dialog
        open={unitModal.open}
        onOpenChange={(open) => setUnitModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {unitModal.item
                ? t('master.products.editUnit')
                : t('master.products.addUnit')}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={unitForm.handleSubmit((vals) => saveUnitMutation.mutate(vals))}
            className="space-y-4"
            noValidate
          >
            <FormField
              label={t('master.products.symbol')}
              required
              error={unitForm.formState.errors.code?.message}
            >
              <Input {...unitForm.register('code')} />
            </FormField>
            <FormField
              label={t('common.name')}
              required
              error={unitForm.formState.errors.name?.message}
            >
              <Input {...unitForm.register('name')} />
            </FormField>
            <FormField label={t('common.description')}>
              <Input {...unitForm.register('description')} />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUnitModal({ open: false, item: null })}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saveUnitMutation.isPending}>
                {saveUnitMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('common.confirmDeleteTitle')}
        description={t('common.confirmDeleteDesc', {
          name: deleteTarget?.name || '',
        })}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
      />
    </div>
  );
}
