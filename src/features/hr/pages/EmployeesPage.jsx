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
import { hrService } from '@/services/hr.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/utils';

export default function EmployeesPage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('employees');
  const empPaging = usePagination();
  const deptPaging = usePagination();
  const [empModal, setEmpModal] = useState({ open: false, item: null });
  const [deptModal, setDeptModal] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const empQuery = useQuery({
    queryKey: ['hr', 'employees', empPaging.queryParams],
    queryFn: () => hrService.listEmployees(empPaging.queryParams),
  });

  const deptQuery = useQuery({
    queryKey: ['hr', 'departments', deptPaging.queryParams],
    queryFn: () => hrService.listDepartments(deptPaging.queryParams),
  });

  const deptLookup = useQuery({
    queryKey: ['hr', 'departments', 'lookup'],
    queryFn: () => hrService.listDepartments({ page: 1, limit: 100 }),
  });

  const empSchema = useMemo(
    () =>
      z.object({
        employeeCode: z.string().min(1, t('validation.required')),
        fullName: z.string().min(1, t('validation.required')),
        email: z.string().email(t('validation.invalidEmail')).or(z.literal('')),
        phone: z.string().optional(),
        departmentId: z.string().optional(),
        position: z.string().min(1, t('validation.required')),
        joinDate: z.string().min(1, t('validation.required')),
        baseSalary: z.coerce.number().min(0, t('validation.nonNegative')),
        status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
      }),
    [t]
  );

  const deptSchema = useMemo(
    () =>
      z.object({
        code: z.string().min(1, t('validation.required')),
        name: z.string().min(1, t('validation.required')),
        description: z.string().optional(),
      }),
    [t]
  );

  const empForm = useForm({
    resolver: zodResolver(empSchema),
    defaultValues: {
      employeeCode: '',
      fullName: '',
      email: '',
      phone: '',
      departmentId: '',
      position: '',
      joinDate: new Date().toISOString().slice(0, 10),
      baseSalary: 0,
      status: 'ACTIVE',
    },
  });

  const deptForm = useForm({
    resolver: zodResolver(deptSchema),
    defaultValues: { code: '', name: '', description: '' },
  });

  const saveEmpMutation = useMutation({
    mutationFn: (vals) => {
      const payload = {
        ...vals,
        email: vals.email || null,
        departmentId: vals.departmentId || null,
      };
      return empModal.item
        ? hrService.updateEmployee(empModal.item.id, payload)
        : hrService.createEmployee(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr', 'employees'] });
      toast.success(empModal.item ? t('common.successUpdated') : t('common.successSaved'));
      setEmpModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveDeptMutation = useMutation({
    mutationFn: (vals) =>
      deptModal.item
        ? hrService.updateDepartment(deptModal.item.id, vals)
        : hrService.createDepartment(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr', 'departments'] });
      toast.success(deptModal.item ? t('common.successUpdated') : t('common.successSaved'));
      setDeptModal({ open: false, item: null });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ type, id }) =>
      type === 'dept' ? hrService.deleteDepartment(id) : hrService.deleteEmployee(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr'] });
      toast.success(t('common.successDeleted'));
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openEmpModal = (item = null) => {
    empForm.reset({
      employeeCode: item?.employeeCode || '',
      fullName: item?.fullName || item?.name || '',
      email: item?.email || '',
      phone: item?.phone || '',
      departmentId: item?.departmentId ? String(item.departmentId) : '',
      position: item?.position || '',
      joinDate: item?.joinDate ? String(item.joinDate).slice(0, 10) : '',
      baseSalary: item?.baseSalary ?? 0,
      status: item?.status || 'ACTIVE',
    });
    setEmpModal({ open: true, item });
  };

  const openDeptModal = (item = null) => {
    deptForm.reset({
      code: item?.code || '',
      name: item?.name || '',
      description: item?.description || '',
    });
    setDeptModal({ open: true, item });
  };

  const empColumns = [
    {
      accessorKey: 'employeeCode',
      header: t('hr.employees.employeeCode'),
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.employeeCode}</span>,
    },
    {
      accessorKey: 'fullName',
      header: t('hr.employees.fullName'),
      cell: ({ row }) => <span className="font-medium text-slate-900">{row.original.fullName || row.original.name}</span>,
    },
    {
      id: 'department',
      header: t('hr.employees.department'),
      cell: ({ row }) => row.original.departmentName || row.original.department?.name || '-',
    },
    { accessorKey: 'position', header: t('hr.employees.position') },
    {
      accessorKey: 'joinDate',
      header: t('hr.employees.joinDate'),
      cell: ({ row }) => formatDate(row.original.joinDate, language),
    },
    {
      accessorKey: 'baseSalary',
      header: t('hr.employees.baseSalary'),
      cell: ({ row }) => <CurrencyText value={row.original.baseSalary ?? 0} />,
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
        <PermissionGate permission={PERMISSIONS.HR_WRITE}>
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => openEmpModal(row.original)}>
              <Pencil className="h-4 w-4 text-slate-500" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setDeleteTarget({ type: 'emp', id: row.original.id, name: row.original.fullName || row.original.name })
              }
            >
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </div>
        </PermissionGate>
      ),
    },
  ];

  const deptColumns = [
    { accessorKey: 'code', header: t('common.code') },
    { accessorKey: 'name', header: t('common.name') },
    { accessorKey: 'description', header: t('common.description') },
    {
      accessorKey: 'headcount',
      header: t('hr.employees.headcount'),
      cell: ({ row }) => <span className="tabular-nums">{row.original.headcount ?? 0}</span>,
    },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <PermissionGate permission={PERMISSIONS.HR_WRITE}>
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => openDeptModal(row.original)}>
              <Pencil className="h-4 w-4 text-slate-500" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDeleteTarget({ type: 'dept', id: row.original.id, name: row.original.name })}
            >
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </div>
        </PermissionGate>
      ),
    },
  ];

  const departments = deptLookup.data?.items || [];

  return (
    <div>
      <PageHeader
        title={t('hr.employees.title')}
        subtitle={t('hr.employees.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.HR_WRITE}>
            {activeTab === 'employees' ? (
              <Button onClick={() => openEmpModal()}>
                <Plus className="h-4 w-4" />
                {t('hr.employees.addEmployee')}
              </Button>
            ) : (
              <Button onClick={() => openDeptModal()}>
                <Plus className="h-4 w-4" />
                {t('hr.employees.addDepartment')}
              </Button>
            )}
          </PermissionGate>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="employees">{t('hr.employees.tabs.employees')}</TabsTrigger>
          <TabsTrigger value="departments">{t('hr.employees.tabs.departments')}</TabsTrigger>
        </TabsList>

        <TabsContent value="employees">
          <DataTable
            columns={empColumns}
            data={empQuery.data?.items || []}
            meta={empQuery.data?.meta}
            loading={empQuery.isLoading}
            error={empQuery.error}
            onRetry={() => empQuery.refetch()}
            search={empPaging.search}
            onSearchChange={empPaging.setSearch}
            onPageChange={empPaging.setPage}
            onLimitChange={empPaging.setLimit}
          />
        </TabsContent>

        <TabsContent value="departments">
          <DataTable
            columns={deptColumns}
            data={deptQuery.data?.items || []}
            meta={deptQuery.data?.meta}
            loading={deptQuery.isLoading}
            error={deptQuery.error}
            onRetry={() => deptQuery.refetch()}
            search={deptPaging.search}
            onSearchChange={deptPaging.setSearch}
            onPageChange={deptPaging.setPage}
            onLimitChange={deptPaging.setLimit}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={empModal.open} onOpenChange={(open) => setEmpModal((p) => ({ ...p, open }))}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{empModal.item ? t('hr.employees.editEmployee') : t('hr.employees.addEmployee')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={empForm.handleSubmit((vals) => saveEmpMutation.mutate(vals))} className="grid gap-4 sm:grid-cols-2" noValidate>
            <FormField label={t('hr.employees.employeeCode')} required error={empForm.formState.errors.employeeCode?.message}>
              <Input {...empForm.register('employeeCode')} />
            </FormField>
            <FormField label={t('hr.employees.fullName')} required error={empForm.formState.errors.fullName?.message}>
              <Input {...empForm.register('fullName')} />
            </FormField>
            <FormField label={t('common.email')} error={empForm.formState.errors.email?.message}>
              <Input type="email" {...empForm.register('email')} />
            </FormField>
            <FormField label={t('common.phone')}>
              <Input {...empForm.register('phone')} />
            </FormField>
            <FormField label={t('hr.employees.department')}>
              <Select
                value={empForm.watch('departmentId') || undefined}
                onValueChange={(val) => empForm.setValue('departmentId', val)}
              >
                <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('hr.employees.position')} required error={empForm.formState.errors.position?.message}>
              <Input {...empForm.register('position')} />
            </FormField>
            <FormField label={t('hr.employees.joinDate')} required error={empForm.formState.errors.joinDate?.message}>
              <Input type="date" {...empForm.register('joinDate')} />
            </FormField>
            <FormField label={t('hr.employees.baseSalary')} error={empForm.formState.errors.baseSalary?.message}>
              <Input type="number" {...empForm.register('baseSalary')} />
            </FormField>
            <FormField label={t('common.status')}>
              <Select
                value={empForm.watch('status')}
                onValueChange={(val) => empForm.setValue('status', val)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{t('common.active')}</SelectItem>
                  <SelectItem value="INACTIVE">{t('common.inactive')}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setEmpModal({ open: false, item: null })}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saveEmpMutation.isPending}>
                {saveEmpMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deptModal.open} onOpenChange={(open) => setDeptModal((p) => ({ ...p, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{deptModal.item ? t('hr.employees.editDepartment') : t('hr.employees.addDepartment')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={deptForm.handleSubmit((vals) => saveDeptMutation.mutate(vals))} className="space-y-4" noValidate>
            <FormField label={t('common.code')} required error={deptForm.formState.errors.code?.message}>
              <Input {...deptForm.register('code')} />
            </FormField>
            <FormField label={t('common.name')} required error={deptForm.formState.errors.name?.message}>
              <Input {...deptForm.register('name')} />
            </FormField>
            <FormField label={t('common.description')}>
              <Input {...deptForm.register('description')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDeptModal({ open: false, item: null })}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saveDeptMutation.isPending}>
                {saveDeptMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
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
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
      />
    </div>
  );
}
