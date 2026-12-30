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
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { FormField } from '@/components/shared/FormField';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
import { warehousesService } from '@/services/masterData.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { formatNumber } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/utils';

export default function WarehousesPage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const paging = usePagination();
  const [modal, setModal] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const query = useQuery({
    queryKey: ['warehouses', paging.queryParams],
    queryFn: () => warehousesService.list(paging.queryParams),
  });

  const schema = useMemo(
    () =>
      z.object({
        code: z.string().min(1, t('validation.required')),
        name: z.string().min(1, t('validation.required')),
        location: z.string().optional(),
        manager: z.string().optional(),
        capacity: z.coerce.number().min(0, t('validation.nonNegative')),
        address: z.string().optional(),
        status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
      }),
    [t]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      code: '',
      name: '',
      location: '',
      manager: '',
      capacity: 0,
      address: '',
      status: 'ACTIVE',
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values) =>
      modal.item
        ? warehousesService.update(modal.item.id, values)
        : warehousesService.create(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success(modal.item ? t('common.successUpdated') : t('common.successSaved'));
      setModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => warehousesService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success(t('common.successDeleted'));
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openModal = (item = null) => {
    form.reset({
      code: item?.code || '',
      name: item?.name || '',
      location: item?.location || '',
      manager: item?.manager || '',
      capacity: item?.capacity ?? 0,
      address: item?.address || '',
      status: item?.status || 'ACTIVE',
    });
    setModal({ open: true, item });
  };

  const columns = [
    {
      accessorKey: 'code',
      header: t('common.code'),
      enableSorting: true,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.code}</span>,
    },
    {
      accessorKey: 'name',
      header: t('common.name'),
      enableSorting: true,
      cell: ({ row }) => <span className="font-medium text-slate-900">{row.original.name}</span>,
    },
    { accessorKey: 'location', header: t('master.warehouses.location') },
    { accessorKey: 'manager', header: t('master.warehouses.manager') },
    {
      accessorKey: 'capacity',
      header: t('master.warehouses.capacity'),
      cell: ({ row }) => (
        <span className="tabular-nums">{formatNumber(row.original.capacity, language)}</span>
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
            <Button variant="ghost" size="icon" onClick={() => openModal(row.original)}>
              <Pencil className="h-4 w-4 text-slate-500" />
            </Button>
          </PermissionGate>
          <PermissionGate permission={PERMISSIONS.MASTER_DELETE}>
            <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row.original)}>
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </PermissionGate>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('master.warehouses.title')}
        subtitle={t('master.warehouses.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.MASTER_WRITE}>
            <Button onClick={() => openModal()}>
              <Plus className="h-4 w-4" />
              {t('master.warehouses.addWarehouse')}
            </Button>
          </PermissionGate>
        }
      />

      <DataTable
        columns={columns}
        data={query.data?.items || []}
        meta={query.data?.meta}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        search={paging.search}
        onSearchChange={paging.setSearch}
        onPageChange={paging.setPage}
        onLimitChange={paging.setLimit}
        onSortChange={paging.handleSortChange}
        sortBy={paging.sortBy}
      />

      <Dialog open={modal.open} onOpenChange={(open) => setModal((p) => ({ ...p, open }))}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {modal.item
                ? t('master.warehouses.editWarehouse')
                : t('master.warehouses.addWarehouse')}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit((vals) => saveMutation.mutate(vals))}
            className="grid gap-4 sm:grid-cols-2"
            noValidate
          >
            <FormField label={t('common.code')} required error={form.formState.errors.code?.message}>
              <Input {...form.register('code')} />
            </FormField>
            <FormField label={t('common.name')} required error={form.formState.errors.name?.message}>
              <Input {...form.register('name')} />
            </FormField>
            <FormField label={t('master.warehouses.location')}>
              <Input {...form.register('location')} />
            </FormField>
            <FormField label={t('master.warehouses.manager')}>
              <Input {...form.register('manager')} />
            </FormField>
            <FormField label={t('master.warehouses.capacity')} error={form.formState.errors.capacity?.message}>
              <Input type="number" {...form.register('capacity')} />
            </FormField>
            <FormField label={t('common.status')}>
              <Select
                value={form.watch('status')}
                onValueChange={(val) => form.setValue('status', val)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{t('common.active')}</SelectItem>
                  <SelectItem value="INACTIVE">{t('common.inactive')}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('common.address')} className="sm:col-span-2">
              <Textarea {...form.register('address')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setModal({ open: false, item: null })}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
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
        description={t('common.confirmDeleteDesc', { name: deleteTarget?.name || '' })}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
