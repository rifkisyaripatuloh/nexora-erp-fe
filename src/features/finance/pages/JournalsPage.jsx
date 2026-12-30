import { useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Plus, Trash2 } from 'lucide-react';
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
import { financeService } from '@/services/finance.service';
import { PERMISSIONS } from '@/config/permissions';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { getErrorMessage } from '@/lib/utils';

export default function JournalsPage() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const paging = usePagination();
  const [createOpen, setCreateOpen] = useState(false);

  const journalsQuery = useQuery({
    queryKey: ['finance', 'journals', paging.queryParams],
    queryFn: () => financeService.listJournals(paging.queryParams),
  });

  const accountsLookup = useQuery({
    queryKey: ['finance', 'accounts', 'lookup'],
    queryFn: () => financeService.listAccounts({ page: 1, limit: 200 }),
  });

  const schema = useMemo(
    () =>
      z
        .object({
          entryDate: z.string().min(1, t('validation.required')),
          reference: z.string().optional(),
          description: z.string().min(1, t('validation.required')),
          lines: z
            .array(
              z.object({
                accountId: z.string().min(1, t('validation.required')),
                debit: z.coerce.number().min(0, t('validation.nonNegative')),
                credit: z.coerce.number().min(0, t('validation.nonNegative')),
              })
            )
            .min(2, t('validation.minItems')),
        })
        .refine(
          (vals) => {
            const totalD = vals.lines.reduce((s, l) => s + Number(l.debit || 0), 0);
            const totalC = vals.lines.reduce((s, l) => s + Number(l.credit || 0), 0);
            return totalD > 0 && Math.abs(totalD - totalC) < 0.01;
          },
          {
            path: ['lines'],
            message: t('validation.journalUnbalanced'),
          }
        ),
    [t]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      entryDate: new Date().toISOString().slice(0, 10),
      reference: '',
      description: '',
      lines: [
        { accountId: '', debit: 0, credit: 0 },
        { accountId: '', debit: 0, credit: 0 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'lines',
  });

  const watchedLines = form.watch('lines') || [];
  const totalDebit = watchedLines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const totalCredit = watchedLines.reduce((s, l) => s + Number(l.credit || 0), 0);
  const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.01;

  const createMutation = useMutation({
    mutationFn: (vals) => financeService.createJournal(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'journals'] });
      toast.success(t('common.successSaved'));
      setCreateOpen(false);
      form.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const postMutation = useMutation({
    mutationFn: (id) => financeService.postJournal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance'] });
      toast.success(t('common.successAction'));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const accounts = accountsLookup.data?.items || [];

  const columns = [
    {
      accessorKey: 'journalNumber',
      header: t('finance.journals.journalNumber'),
      cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.journalNumber}</span>,
    },
    {
      accessorKey: 'entryDate',
      header: t('finance.journals.entryDate'),
      cell: ({ row }) => formatDate(row.original.entryDate, language),
    },
    { accessorKey: 'reference', header: t('finance.journals.reference') },
    { accessorKey: 'description', header: t('common.description') },
    {
      accessorKey: 'totalDebit',
      header: t('finance.journals.totalDebit'),
      cell: ({ row }) => <CurrencyText value={row.original.totalDebit ?? 0} />,
    },
    {
      accessorKey: 'totalCredit',
      header: t('finance.journals.totalCredit'),
      cell: ({ row }) => <CurrencyText value={row.original.totalCredit ?? 0} />,
    },
    {
      accessorKey: 'status',
      header: t('common.status'),
      cell: ({ row }) => <StatusBadge status={row.original.status || 'DRAFT'} />,
    },
    {
      id: 'actions',
      header: t('common.actions'),
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: ({ row }) => (
        <PermissionGate permission={PERMISSIONS.FINANCE_POST}>
          {row.original.status === 'DRAFT' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => postMutation.mutate(row.original.id)}
              disabled={postMutation.isPending}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {t('finance.journals.postJournal')}
            </Button>
          )}
        </PermissionGate>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('finance.journals.title')}
        subtitle={t('finance.journals.subtitle')}
        actions={
          <PermissionGate permission={PERMISSIONS.FINANCE_WRITE}>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              {t('finance.journals.addJournal')}
            </Button>
          </PermissionGate>
        }
      />

      <DataTable
        columns={columns}
        data={journalsQuery.data?.items || []}
        meta={journalsQuery.data?.meta}
        loading={journalsQuery.isLoading}
        error={journalsQuery.error}
        onRetry={() => journalsQuery.refetch()}
        search={paging.search}
        onSearchChange={paging.setSearch}
        onPageChange={paging.setPage}
        onLimitChange={paging.setLimit}
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('finance.journals.addJournal')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('finance.journals.entryDate')} required error={form.formState.errors.entryDate?.message}>
                <Input type="date" {...form.register('entryDate')} />
              </FormField>
              <FormField label={t('finance.journals.reference')}>
                <Input {...form.register('reference')} />
              </FormField>
            </div>
            <FormField label={t('common.description')} required error={form.formState.errors.description?.message}>
              <Input {...form.register('description')} />
            </FormField>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-700">{t('finance.journals.account')}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ accountId: '', debit: 0, credit: 0 })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t('finance.journals.addLine')}
                </Button>
              </div>
              <div className="space-y-2 rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                {fields.map((field, idx) => (
                  <div key={field.id} className="grid gap-2 sm:grid-cols-12 items-center">
                    <div className="sm:col-span-5">
                      <Select
                        value={form.watch(`lines.${idx}.accountId`) || undefined}
                        onValueChange={(val) => form.setValue(`lines.${idx}.accountId`, val)}
                      >
                        <SelectTrigger><SelectValue placeholder={t('finance.journals.account')} /></SelectTrigger>
                        <SelectContent>
                          {accounts.map((acc) => (
                            <SelectItem key={acc.id} value={String(acc.id)}>
                              {acc.code} — {acc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-3">
                      <Input type="number" placeholder={t('finance.journals.debit')} {...form.register(`lines.${idx}.debit`)} />
                    </div>
                    <div className="sm:col-span-3">
                      <Input type="number" placeholder={t('finance.journals.credit')} {...form.register(`lines.${idx}.credit`)} />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={fields.length <= 2}
                        onClick={() => remove(idx)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {form.formState.errors.lines?.message && (
                <p className="text-xs font-medium text-rose-600">{form.formState.errors.lines.message}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 text-sm border border-slate-200">
              <div className="flex gap-6">
                <span>
                  {t('finance.journals.totalDebit')}:{' '}
                  <strong className="tabular-nums"><CurrencyText value={totalDebit} /></strong>
                </span>
                <span>
                  {t('finance.journals.totalCredit')}:{' '}
                  <strong className="tabular-nums"><CurrencyText value={totalCredit} /></strong>
                </span>
              </div>
              <span className={isBalanced ? 'text-xs font-semibold text-emerald-600' : 'text-xs font-semibold text-rose-600'}>
                {isBalanced ? t('finance.journals.balanced') : t('finance.journals.unbalanced')}
              </span>
            </div>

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
