import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { CurrencyText } from '@/components/shared/CurrencyText';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { FormField } from '@/components/shared/FormField';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { Badge } from '@/components/ui/badge';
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
import { financeService } from '@/services/finance.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

const ACCOUNT_TYPES = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];

export default function AccountsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const paging = usePagination();
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [modal, setModal] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const query = useQuery({
    queryKey: ['finance', 'accounts', paging.queryParams, typeFilter],
    queryFn: () =>
      financeService.listAccounts({
        ...paging.queryParams,
        ...(typeFilter !== 'ALL' ? { type: typeFilter } : {}),
      }),
  });

  const schema = useMemo(
    () =>
      z.object({
        code: z.string().min(1, t('validation.required')),
        name: z.string().min(1, t('validation.required')),
        type: z.enum(['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE']),
        description: z.string().optional(),
      }),
    [t]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { code: '', name: '', type: 'ASSET', description: '' },
  });

  const saveMutation = useMutation({
    mutationFn: (vals) =>
      modal.item
        ? financeService.updateAccount(modal.item.id, vals)
        : financeService.createAccount(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'accounts'] });
      toast.success(modal.item ? t('common.successUpdated') : t('common.successSaved'));
      setModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => financeService.deleteAccount(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'accounts'] });
      toast.success(t('common.successDeleted'));
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openModal = (item = null) => {
    form.reset({
      code: item?.code || '',
      name: item?.name || '',
      type: item?.type || 'ASSET',
      description: item?.description || '',
    });
    setModal({ open: true, item });
  };

  const columns = [
    {
      accessorKey: 'code',
      header: t('finance.accounts.accountCode'),
      enableSorting: true,
      cell: ({ row }) => <span className="font-mono text-xs font-semibold">{row.original.code}</span>,
    },
    {
      accessorKey: 'name',
      header: t('finance.accounts.accountName'),
      enableSorting: true,
      cell: ({ row }) => <span className="font-medium text-slate-900">{row.original.name}</span>,
    },
    {
      accessorKey: 'type',
      header: t('finance.accounts.type'),
      cell: ({ row }) => (
        <Badge variant="outline">
          {t(`finance.accounts.types.${row.original.type}`)}
        </Badge>
      ),
    },
    {
      accessorKey: 'balance',
      header: t('finance.accounts.balance'),
      cell: ({ row }) => <CurrencyText value={row.original.balance ?? 0} className="font-medium" />,
    },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <PermissionGate permission={PERMISSIONS.FINANCE_WRITE}>
            <Button variant="ghost" size="icon" onClick={() => openModal(row.original)}>
              <Pencil className="h-4 w-4 text-slate-500" />
            </Button>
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
        title={t('finance.accounts.title')}
        subtitle={t('finance.accounts.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.FINANCE_WRITE}>
            <Button onClick={() => openModal()}>
              <Plus className="h-4 w-4" />
              {t('finance.accounts.addAccount')}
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
        toolbarExtra={
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[160px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('common.all')}</SelectItem>
              {ACCOUNT_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {t(`finance.accounts.types.${type}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <Dialog open={modal.open} onOpenChange={(open) => setModal((p) => ({ ...p, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {modal.item ? t('finance.accounts.editAccount') : t('finance.accounts.addAccount')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit((vals) => saveMutation.mutate(vals))} className="space-y-4" noValidate>
            <FormField label={t('finance.accounts.accountCode')} required error={form.formState.errors.code?.message}>
              <Input {...form.register('code')} />
            </FormField>
            <FormField label={t('finance.accounts.accountName')} required error={form.formState.errors.name?.message}>
              <Input {...form.register('name')} />
            </FormField>
            <FormField label={t('finance.accounts.type')}>
              <Select value={form.watch('type')} onValueChange={(val) => form.setValue('type', val)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ACCOUNT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(`finance.accounts.types.${type}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('common.description')}>
              <Input {...form.register('description')} />
            </FormField>
            <DialogFooter>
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
