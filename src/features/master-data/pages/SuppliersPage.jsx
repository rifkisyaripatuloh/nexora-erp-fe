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
import { suppliersService } from '@/services/masterData.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

export default function SuppliersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const paging = usePagination();
  const [modal, setModal] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const query = useQuery({
    queryKey: ['suppliers', paging.queryParams],
    queryFn: () => suppliersService.list(paging.queryParams),
  });

  const schema = useMemo(
    () =>
      z.object({
        code: z.string().min(1, t('validation.required')),
        name: z.string().min(1, t('validation.required')),
        contactPerson: z.string().optional(),
        email: z.string().email(t('validation.invalidEmail')).or(z.literal('')),
        phone: z.string().optional(),
        taxId: z.string().optional(),
        paymentTerms: z.coerce.number().min(0, t('validation.nonNegative')),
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
      contactPerson: '',
      email: '',
      phone: '',
      taxId: '',
      paymentTerms: 30,
      address: '',
      status: 'ACTIVE',
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values) =>
      modal.item
        ? suppliersService.update(modal.item.id, values)
        : suppliersService.create(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success(modal.item ? t('common.successUpdated') : t('common.successSaved'));
      setModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => suppliersService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success(t('common.successDeleted'));
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openModal = (item = null) => {
    form.reset({
      code: item?.code || '',
      name: item?.name || '',
      contactPerson: item?.contactPerson || '',
      email: item?.email || '',
      phone: item?.phone || '',
      taxId: item?.taxId || '',
      paymentTerms: item?.paymentTerms ?? 30,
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
    { accessorKey: 'contactPerson', header: t('master.suppliers.contactPerson') },
    { accessorKey: 'email', header: t('common.email') },
    { accessorKey: 'phone', header: t('common.phone') },
    { accessorKey: 'taxId', header: t('master.suppliers.taxId') },
    {
      accessorKey: 'paymentTerms',
      header: t('master.suppliers.paymentTerms'),
      cell: ({ row }) => <span className="tabular-nums">{row.original.paymentTerms ?? 0}</span>,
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
        title={t('master.suppliers.title')}
        subtitle={t('master.suppliers.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.MASTER_WRITE}>
            <Button onClick={() => openModal()}>
              <Plus className="h-4 w-4" />
              {t('master.suppliers.addSupplier')}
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
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {modal.item ? t('master.suppliers.editSupplier') : t('master.suppliers.addSupplier')}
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
            <FormField label={t('master.suppliers.contactPerson')}>
              <Input {...form.register('contactPerson')} />
            </FormField>
            <FormField label={t('common.email')} error={form.formState.errors.email?.message}>
              <Input type="email" {...form.register('email')} />
            </FormField>
            <FormField label={t('common.phone')}>
              <Input {...form.register('phone')} />
            </FormField>
            <FormField label={t('master.suppliers.taxId')}>
              <Input {...form.register('taxId')} />
            </FormField>
            <FormField label={t('master.suppliers.paymentTerms')} error={form.formState.errors.paymentTerms?.message}>
              <Input type="number" {...form.register('paymentTerms')} />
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
