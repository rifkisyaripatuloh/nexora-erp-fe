import { useEffect, useMemo, useState } from 'react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { settingsService } from '@/services/reports.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

export default function SettingsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('company');
  const userPaging = usePagination();
  const [userModal, setUserModal] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const companyQuery = useQuery({
    queryKey: ['settings', 'company'],
    queryFn: () => settingsService.getCompany(),
  });

  const usersQuery = useQuery({
    queryKey: ['settings', 'users', userPaging.queryParams],
    queryFn: () => settingsService.listUsers(userPaging.queryParams),
    enabled: activeTab === 'users',
  });

  const companyForm = useForm({
    defaultValues: {
      name: '',
      taxId: '',
      email: '',
      phone: '',
      currency: 'IDR',
      fiscalStartMonth: 1,
      address: '',
    },
  });

  useEffect(() => {
    if (companyQuery.data) {
      companyForm.reset({
        name: companyQuery.data.name || '',
        taxId: companyQuery.data.taxId || '',
        email: companyQuery.data.email || '',
        phone: companyQuery.data.phone || '',
        currency: companyQuery.data.currency || 'IDR',
        fiscalStartMonth: companyQuery.data.fiscalStartMonth || 1,
        address: companyQuery.data.address || '',
      });
    }
  }, [companyQuery.data, companyForm]);

  const userSchema = useMemo(
    () =>
      z.object({
        name: z.string().min(1, t('validation.required')),
        email: z.string().email(t('validation.invalidEmail')),
        role: z.string().min(1, t('validation.required')),
        department: z.string().optional(),
        password: userModal.item
          ? z.string().min(6, t('validation.minLength', { min: 6 })).or(z.literal('')).optional()
          : z.string().min(6, t('validation.minLength', { min: 6 })),
        status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
      }),
    [t, userModal.item]
  );

  const userForm = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: '',
      email: '',
      role: 'STAFF',
      department: '',
      password: '',
      status: 'ACTIVE',
    },
  });

  const saveCompanyMutation = useMutation({
    mutationFn: (vals) => settingsService.updateCompany(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'company'] });
      toast.success(t('common.successUpdated'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveUserMutation = useMutation({
    mutationFn: (vals) => {
      const payload = {
        name: vals.name,
        email: vals.email,
        role: vals.role,
        department: vals.department || null,
        status: vals.status,
      };
      if (vals.password && vals.password.trim().length > 0) {
        payload.password = vals.password;
      }
      return userModal.item
        ? settingsService.updateUser(userModal.item.id, payload)
        : settingsService.createUser(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'users'] });
      toast.success(userModal.item ? t('common.successUpdated') : t('common.successSaved'));
      setUserModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id) => settingsService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'users'] });
      toast.success(t('common.successDeleted'));
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openUserModal = (item = null) => {
    userForm.reset({
      name: item?.name || '',
      email: item?.email || '',
      role: item?.role || 'STAFF',
      department: item?.department || '',
      password: '',
      status: item?.status || 'ACTIVE',
    });
    setUserModal({ open: true, item });
  };

  const userColumns = [
    {
      accessorKey: 'name',
      header: t('common.name'),
      cell: ({ row }) => <span className="font-medium text-slate-900">{row.original.name}</span>,
    },
    { accessorKey: 'email', header: t('common.email') },
    { accessorKey: 'role', header: t('settings.role') },
    { accessorKey: 'department', header: t('auth.department') },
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
        <PermissionGate permission={PERMISSIONS.SETTINGS_WRITE}>
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => openUserModal(row.original)}>
              <Pencil className="h-4 w-4 text-slate-500" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row.original)}>
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </div>
        </PermissionGate>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
        actions={
          activeTab === 'users' && (
            <PermissionGate permission={PERMISSIONS.SETTINGS_WRITE}>
              <Button onClick={() => openUserModal()}>
                <Plus className="h-4 w-4" />
                {t('settings.addUser')}
              </Button>
            </PermissionGate>
          )
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="company">{t('settings.tabs.company')}</TabsTrigger>
          <TabsTrigger value="users">{t('settings.tabs.users')}</TabsTrigger>
        </TabsList>

        <TabsContent value="company">
          <Card className="max-w-2xl">
            <CardHeader><CardTitle>{t('settings.tabs.company')}</CardTitle></CardHeader>
            <CardContent>
              <form
                onSubmit={companyForm.handleSubmit((vals) => saveCompanyMutation.mutate(vals))}
                className="grid gap-4 sm:grid-cols-2"
              >
                <FormField label={t('settings.companyName')} className="sm:col-span-2">
                  <Input {...companyForm.register('name')} />
                </FormField>
                <FormField label={t('settings.taxId')}>
                  <Input {...companyForm.register('taxId')} />
                </FormField>
                <FormField label={t('settings.currency')}>
                  <Select
                    value={companyForm.watch('currency')}
                    onValueChange={(val) => companyForm.setValue('currency', val)}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IDR">IDR — Indonesian Rupiah</SelectItem>
                      <SelectItem value="USD">USD — US Dollar</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField label={t('settings.fiscalStart')}>
                  <Input
                    type="number"
                    min="1"
                    max="12"
                    {...companyForm.register('fiscalStartMonth', { valueAsNumber: true })}
                  />
                </FormField>
                <FormField label={t('common.email')}>
                  <Input type="email" {...companyForm.register('email')} />
                </FormField>
                <FormField label={t('common.phone')}>
                  <Input {...companyForm.register('phone')} />
                </FormField>
                <FormField label={t('common.address')} className="sm:col-span-2">
                  <Textarea {...companyForm.register('address')} />
                </FormField>
                <PermissionGate permission={PERMISSIONS.SETTINGS_WRITE}>
                  <div className="sm:col-span-2">
                    <Button type="submit" disabled={saveCompanyMutation.isPending}>
                      {saveCompanyMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                      {t('common.save')}
                    </Button>
                  </div>
                </PermissionGate>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <DataTable
            columns={userColumns}
            data={usersQuery.data?.items || []}
            meta={usersQuery.data?.meta}
            loading={usersQuery.isLoading}
            error={usersQuery.error}
            onRetry={() => usersQuery.refetch()}
            search={userPaging.search}
            onSearchChange={userPaging.setSearch}
            onPageChange={userPaging.setPage}
            onLimitChange={userPaging.setLimit}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={userModal.open} onOpenChange={(open) => setUserModal((p) => ({ ...p, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{userModal.item ? t('settings.editUser') : t('settings.addUser')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={userForm.handleSubmit((vals) => saveUserMutation.mutate(vals))} className="space-y-4" noValidate>
            <FormField label={t('common.name')} required error={userForm.formState.errors.name?.message}>
              <Input {...userForm.register('name')} />
            </FormField>
            <FormField label={t('common.email')} required error={userForm.formState.errors.email?.message}>
              <Input type="email" {...userForm.register('email')} />
            </FormField>
            <FormField label={t('settings.role')}>
              <Select value={userForm.watch('role')} onValueChange={(val) => userForm.setValue('role', val)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SUPER_ADMIN">SUPER_ADMIN</SelectItem>
                  <SelectItem value="MANAGER">MANAGER</SelectItem>
                  <SelectItem value="FINANCE">FINANCE</SelectItem>
                  <SelectItem value="INVENTORY">INVENTORY</SelectItem>
                  <SelectItem value="HR">HR</SelectItem>
                  <SelectItem value="STAFF">STAFF</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('auth.department')}>
              <Input {...userForm.register('department')} />
            </FormField>
            <FormField label={t('common.status')}>
              <Select
                value={userForm.watch('status')}
                onValueChange={(val) => userForm.setValue('status', val)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{t('common.active')}</SelectItem>
                  <SelectItem value="INACTIVE">{t('common.inactive')}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            {!userModal.item && (
              <FormField
                label={t('auth.passwordLabel')}
                required
                error={userForm.formState.errors.password?.message}
              >
                <Input type="password" {...userForm.register('password')} />
              </FormField>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUserModal({ open: false, item: null })}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saveUserMutation.isPending}>
                {saveUserMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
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
        loading={deleteUserMutation.isPending}
        onConfirm={() => deleteTarget && deleteUserMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
