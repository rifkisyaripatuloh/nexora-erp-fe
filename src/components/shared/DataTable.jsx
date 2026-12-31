import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils';

export function DataTable({
  columns,
  data = [],
  meta,
  loading = false,
  error = null,
  onRetry,
  search = '',
  onSearchChange,
  searchPlaceholder,
  onPageChange,
  onLimitChange,
  onSortChange,
  sortBy,
  toolbarExtra,
  emptyTitle,
  emptyDescription,
}) {
  const { t } = useTranslation();

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: meta?.totalPages ?? 1,
  });

  const page = meta?.page ?? 1;
  const limit = meta?.limit ?? 10;
  const total = meta?.total ?? data.length;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="rounded-lg border border-hairline bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
      {(onSearchChange || toolbarExtra) && (
        <div className="flex flex-col gap-3 border-b border-hairline p-4 sm:flex-row sm:items-center sm:justify-between">
          {onSearchChange ? (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder || t('common.searchPlaceholder')}
                className="pl-9"
              />
            </div>
          ) : (
            <div />
          )}
          {toolbarExtra && (
            <div className="flex flex-wrap items-center gap-2">{toolbarExtra}</div>
          )}
        </div>
      )}

      {error ? (
        <div className="p-4">
          <ErrorState error={error} onRetry={onRetry} />
        </div>
      ) : (
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = Boolean(onSortChange && header.column.columnDef.enableSorting);
                  const columnKey = header.column.columnDef.sortKey || header.column.id;
                  return (
                    <TableHead
                      key={header.id}
                      className={cn(header.column.columnDef.headerClassName)}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={() => onSortChange(columnKey)}
                          className={cn(
                            'inline-flex items-center gap-1 hover:text-slate-900 transition-colors',
                            sortBy === columnKey && 'text-primary'
                          )}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {loading ? (
              Array.from({ length: Math.min(limit, 6) }).map((_, rowIdx) => (
                <TableRow key={`skeleton-${rowIdx}`}>
                  {columns.map((col, colIdx) => (
                    <TableCell key={`skeleton-${rowIdx}-${col.id || colIdx}`}>
                      <Skeleton className="h-4 w-full max-w-[160px]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="p-0">
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(cell.column.columnDef.cellClassName)}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      {!error && (onPageChange || onLimitChange) && (
        <div className="flex flex-col gap-3 border-t border-hairline bg-canvas/45 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span>
              {t('common.showingRange', { from, to, total })}
            </span>
            {onLimitChange && (
              <div className="flex items-center gap-2">
                <span>{t('common.rowsPerPage')}</span>
                <Select
                  value={String(limit)}
                  onValueChange={(val) => onLimitChange(Number(val))}
                >
                  <SelectTrigger className="h-8 w-[72px] bg-white text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[10, 20, 50, 100].map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {onPageChange && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600">
                {t('common.pageInfo', { page, totalPages })}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1 || loading}
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">{t('common.previous')}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages || loading}
              >
                <span className="hidden sm:inline">{t('common.next')}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
