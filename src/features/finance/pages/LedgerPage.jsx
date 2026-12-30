import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Landmark, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { CurrencyText } from '@/components/shared/CurrencyText';
import { ErrorState } from '@/components/shared/ErrorState';
import { EmptyState } from '@/components/shared/EmptyState';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { financeService } from '@/services/finance.service';
import { useTranslation } from '@/i18n';
import { formatCurrency, formatDate } from '@/lib/formatters';

export default function LedgerPage() {
  const { t, language } = useTranslation();
  const [accountId, setAccountId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const accountsQuery = useQuery({
    queryKey: ['finance', 'accounts', 'lookup'],
    queryFn: () => financeService.listAccounts({ page: 1, limit: 200 }),
  });

  const ledgerQuery = useQuery({
    queryKey: ['finance', 'ledger', accountId, dateFrom, dateTo],
    queryFn: () =>
      financeService.getLedger({
        ...(accountId ? { accountId } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      }),
    enabled: Boolean(accountId),
  });

  const arapQuery = useQuery({
    queryKey: ['finance', 'arap'],
    queryFn: () => financeService.getReceivablesPayables(),
  });

  const accounts = accountsQuery.data?.items || [];
  const entries = Array.isArray(ledgerQuery.data?.entries)
    ? ledgerQuery.data.entries
    : Array.isArray(ledgerQuery.data)
      ? ledgerQuery.data
      : [];
  const arap = arapQuery.data || {};

  return (
    <div>
      <PageHeader
        title={t('finance.ledger.title')}
        subtitle={t('finance.ledger.subtitle')}
      />

      <Tabs defaultValue="ledger">
        <TabsList>
          <TabsTrigger value="ledger">{t('finance.ledger.tabs.ledger')}</TabsTrigger>
          <TabsTrigger value="arap">{t('finance.ledger.tabs.arap')}</TabsTrigger>
        </TabsList>

        <TabsContent value="ledger" className="space-y-4">
          <Card className="p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t('finance.ledger.selectAccount')}</Label>
                <Select value={accountId || undefined} onValueChange={setAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('common.selectOption')} />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((acc) => (
                      <SelectItem key={acc.id} value={String(acc.id)}>
                        {acc.code} — {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t('finance.ledger.dateFrom')}</Label>
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('finance.ledger.dateTo')}</Label>
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            {!accountId ? (
              <EmptyState title={t('finance.ledger.selectAccount')} />
            ) : ledgerQuery.isError ? (
              <div className="p-4">
                <ErrorState error={ledgerQuery.error} onRetry={() => ledgerQuery.refetch()} />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.date')}</TableHead>
                    <TableHead>{t('finance.journals.journalNumber')}</TableHead>
                    <TableHead>{t('common.description')}</TableHead>
                    <TableHead className="text-right">{t('finance.journals.debit')}</TableHead>
                    <TableHead className="text-right">{t('finance.journals.credit')}</TableHead>
                    <TableHead className="text-right">{t('finance.ledger.runningBalance')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="p-0">
                        <EmptyState />
                      </TableCell>
                    </TableRow>
                  ) : (
                    entries.map((entry, idx) => (
                      <TableRow key={entry.id || idx}>
                        <TableCell>{formatDate(entry.date || entry.entryDate, language)}</TableCell>
                        <TableCell className="font-mono text-xs">{entry.journalNumber || entry.reference || '-'}</TableCell>
                        <TableCell>{entry.description || '-'}</TableCell>
                        <TableCell className="text-right"><CurrencyText value={entry.debit || 0} /></TableCell>
                        <TableCell className="text-right"><CurrencyText value={entry.credit || 0} /></TableCell>
                        <TableCell className="text-right font-semibold"><CurrencyText value={entry.balance || 0} /></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="arap" className="space-y-4">
          {arapQuery.isError ? (
            <ErrorState error={arapQuery.error} onRetry={() => arapQuery.refetch()} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                loading={arapQuery.isLoading}
                title={t('finance.ledger.totalAr')}
                value={formatCurrency(arap.totalReceivables ?? 0, language)}
                icon={Wallet}
                iconClassName="bg-blue-50 text-blue-600"
              />
              <StatCard
                loading={arapQuery.isLoading}
                title={t('finance.ledger.overdueAr')}
                value={formatCurrency(arap.overdueReceivables ?? 0, language)}
                icon={Wallet}
                iconClassName="bg-rose-50 text-rose-600"
              />
              <StatCard
                loading={arapQuery.isLoading}
                title={t('finance.ledger.totalAp')}
                value={formatCurrency(arap.totalPayables ?? 0, language)}
                icon={Landmark}
                iconClassName="bg-amber-50 text-amber-600"
              />
              <StatCard
                loading={arapQuery.isLoading}
                title={t('finance.ledger.overdueAp')}
                value={formatCurrency(arap.overduePayables ?? 0, language)}
                icon={Landmark}
                iconClassName="bg-rose-50 text-rose-600"
              />
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
