import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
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

export default function AttendancePage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('attendance');
  const attPaging = usePagination();
  const leavePaging = usePagination();
  const [attOpen, setAttOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const empLookup = useQuery({
    queryKey: ['hr', 'employees', 'lookup'],
    queryFn: () => hrService.listEmployees({ page: 1, limit: 100 }),
  });

  const attQuery = useQuery({
    queryKey: ['hr', 'attendance', attPaging.queryParams],
    queryFn: () => hrService.listAttendance(attPaging.queryParams),
  });

  const leaveQuery = useQuery({
    queryKey: ['hr', 'leaves', leavePaging.queryParams],
    queryFn: () => hrService.listLeaves(leavePaging.queryParams),
  });

  const attSchema = useMemo(
    () =>
      z.object({
        employeeId: z.string().min(1, t('validation.required')),
        date: z.string().min(1, t('validation.required')),
        checkIn: z.string().optional(),
        checkOut: z.string().optional(),
        status: z.enum(['PRESENT', 'LATE', 'ABSENT', 'LEAVE']),
        notes: z.string().optional(),
      }),
    [t]
  );

  const leaveSchema = useMemo(
    () =>
      z.object({
        employeeId: z.string().min(1, t('validation.required')),
        leaveType: z.string().min(1, t('validation.required')),
        startDate: z.string().min(1, t('validation.required')),
        endDate: z.string().min(1, t('validation.required')),
        reason: z.string().min(1, t('validation.required')),
      }),
    [t]
  );

  const attForm = useForm({
    resolver: zodResolver(attSchema),
    defaultValues: {
      employeeId: '',
      date: new Date().toISOString().slice(0, 10),
      checkIn: '08:00',
      checkOut: '17:00',
      status: 'PRESENT',
      notes: '',
    },
  });

  const leaveForm = useForm({
    resolver: zodResolver(leaveSchema),
    defaultValues: {
      employeeId: '',
      leaveType: 'ANNUAL',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date().toISOString().slice(0, 10),
      reason: '',
    },
  });

  const attMutation = useMutation({
    mutationFn: (vals) => hrService.recordAttendance(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr', 'attendance'] });
      toast.success(t('common.successSaved'));
      setAttOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const leaveMutation = useMutation({
    mutationFn: (vals) => hrService.createLeave(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr', 'leaves'] });
      toast.success(t('common.successSaved'));
      setLeaveOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, status }) => hrService.decideLeave(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hr', 'leaves'] });
      toast.success(t('common.successAction'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const employees = empLookup.data?.items || [];

  const attColumns = [
    {
      accessorKey: 'date',
      header: t('common.date'),
      cell: ({ row }) => formatDate(row.original.date, language),
    },
    {
      id: 'employee',
      header: t('hr.attendance.employee'),
      cell: ({ row }) => row.original.employeeName || row.original.employee?.fullName || '-',
    },
    { accessorKey: 'checkIn', header: t('hr.attendance.checkIn') },
    { accessorKey: 'checkOut', header: t('hr.attendance.checkOut') },
    {
      accessorKey: 'status',
      header: t('common.status'),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
  ];

  const leaveColumns = [
    {
      id: 'employee',
      header: t('hr.attendance.employee'),
      cell: ({ row }) => row.original.employeeName || row.original.employee?.fullName || '-',
    },
    { accessorKey: 'leaveType', header: t('hr.attendance.leaveType') },
    {
      accessorKey: 'startDate',
      header: t('hr.attendance.startDate'),
      cell: ({ row }) => formatDate(row.original.startDate, language),
    },
    {
      accessorKey: 'endDate',
      header: t('hr.attendance.endDate'),
      cell: ({ row }) => formatDate(row.original.endDate, language),
    },
    { accessorKey: 'reason', header: t('hr.attendance.reason') },
    {
      accessorKey: 'status',
      header: t('common.status'),
      cell: ({ row }) => <StatusBadge status={row.original.status || 'PENDING'} />,
    },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <PermissionGate permission={PERMISSIONS.HR_APPROVE}>
          {row.original.status === 'PENDING' && (
            <div className="flex justify-end gap-1">
              <Button
                size="icon"
                variant="outline"
                onClick={() => decideMutation.mutate({ id: row.original.id, status: 'APPROVED' })}
                title={t('common.approve')}
              >
                <Check className="h-4 w-4 text-emerald-600" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                onClick={() => decideMutation.mutate({ id: row.original.id, status: 'REJECTED' })}
                title={t('common.reject')}
              >
                <X className="h-4 w-4 text-rose-600" />
              </Button>
            </div>
          )}
        </PermissionGate>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('hr.attendance.title')}
        subtitle={t('hr.attendance.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.HR_WRITE}>
            {activeTab === 'attendance' ? (
              <Button onClick={() => setAttOpen(true)}>
                <Plus className="h-4 w-4" />
                {t('hr.attendance.recordAttendance')}
              </Button>
            ) : (
              <Button onClick={() => setLeaveOpen(true)}>
                <Plus className="h-4 w-4" />
                {t('hr.attendance.requestLeave')}
              </Button>
            )}
          </PermissionGate>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="attendance">{t('hr.attendance.tabs.attendance')}</TabsTrigger>
          <TabsTrigger value="leaves">{t('hr.attendance.tabs.leaves')}</TabsTrigger>
        </TabsList>

        <TabsContent value="attendance">
          <DataTable
            columns={attColumns}
            data={attQuery.data?.items || []}
            meta={attQuery.data?.meta}
            loading={attQuery.isLoading}
            error={attQuery.error}
            onRetry={() => attQuery.refetch()}
            search={attPaging.search}
            onSearchChange={attPaging.setSearch}
            onPageChange={attPaging.setPage}
            onLimitChange={attPaging.setLimit}
          />
        </TabsContent>

        <TabsContent value="leaves">
          <DataTable
            columns={leaveColumns}
            data={leaveQuery.data?.items || []}
            meta={leaveQuery.data?.meta}
            loading={leaveQuery.isLoading}
            error={leaveQuery.error}
            onRetry={() => leaveQuery.refetch()}
            search={leavePaging.search}
            onSearchChange={leavePaging.setSearch}
            onPageChange={leavePaging.setPage}
            onLimitChange={leavePaging.setLimit}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={attOpen} onOpenChange={setAttOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('hr.attendance.recordAttendance')}</DialogTitle></DialogHeader>
          <form onSubmit={attForm.handleSubmit((vals) => attMutation.mutate(vals))} className="space-y-4" noValidate>
            <FormField label={t('hr.attendance.employee')} required error={attForm.formState.errors.employeeId?.message}>
              <Select value={attForm.watch('employeeId') || undefined} onValueChange={(val) => attForm.setValue('employeeId', val)}>
                <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id} value={String(e.id)}>{e.fullName || e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('common.date')} required>
              <Input type="date" {...attForm.register('date')} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('hr.attendance.checkIn')}>
                <Input type="time" {...attForm.register('checkIn')} />
              </FormField>
              <FormField label={t('hr.attendance.checkOut')}>
                <Input type="time" {...attForm.register('checkOut')} />
              </FormField>
            </div>
            <FormField label={t('common.status')}>
              <Select value={attForm.watch('status')} onValueChange={(val) => attForm.setValue('status', val)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRESENT">{t('status.PRESENT')}</SelectItem>
                  <SelectItem value="LATE">{t('status.LATE')}</SelectItem>
                  <SelectItem value="ABSENT">{t('status.ABSENT')}</SelectItem>
                  <SelectItem value="LEAVE">{t('status.LEAVE')}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('common.notes')}>
              <Input {...attForm.register('notes')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAttOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={attMutation.isPending}>
                {attMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('hr.attendance.requestLeave')}</DialogTitle></DialogHeader>
          <form onSubmit={leaveForm.handleSubmit((vals) => leaveMutation.mutate(vals))} className="space-y-4" noValidate>
            <FormField label={t('hr.attendance.employee')} required error={leaveForm.formState.errors.employeeId?.message}>
              <Select value={leaveForm.watch('employeeId') || undefined} onValueChange={(val) => leaveForm.setValue('employeeId', val)}>
                <SelectTrigger><SelectValue placeholder={t('common.selectOption')} /></SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id} value={String(e.id)}>{e.fullName || e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t('hr.attendance.leaveType')}>
              <Select value={leaveForm.watch('leaveType')} onValueChange={(val) => leaveForm.setValue('leaveType', val)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ANNUAL">Annual / Tahunan</SelectItem>
                  <SelectItem value="SICK">Sick / Sakit</SelectItem>
                  <SelectItem value="UNPAID">Unpaid / Tanpa Gaji</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('hr.attendance.startDate')} required>
                <Input type="date" {...leaveForm.register('startDate')} />
              </FormField>
              <FormField label={t('hr.attendance.endDate')} required>
                <Input type="date" {...leaveForm.register('endDate')} />
              </FormField>
            </div>
            <FormField label={t('hr.attendance.reason')} required error={leaveForm.formState.errors.reason?.message}>
              <Input {...leaveForm.register('reason')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLeaveOpen(false)}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={leaveMutation.isPending}>
                {leaveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
