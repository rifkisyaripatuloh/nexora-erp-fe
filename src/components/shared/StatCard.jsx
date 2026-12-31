import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendLabel,
  iconClassName,
  loading = false,
}) {
  if (loading) {
    return (
      <Card className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2.5 w-2/3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-9 w-9 rounded-md" />
        </div>
      </Card>
    );
  }

  const isPositive = typeof trend === 'number' && trend >= 0;

  return (
    <Card className="editorial-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 truncate">
            {title}
          </p>
          <p className="mt-2.5 font-display text-[22px] sm:text-2xl font-bold tracking-tight text-ink-950 tabular-nums truncate">
            {value}
          </p>
          {typeof trend === 'number' && (
            <div className="mt-2 flex items-center gap-1.5 text-xs">
              <span
                className={cn(
                  'inline-flex items-center font-mono text-[11px] font-semibold tabular-nums',
                  isPositive ? 'text-veridian' : 'text-terracotta'
                )}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {Math.abs(trend).toFixed(1)}%
              </span>
              {trendLabel && (
                <span className="text-slate-400 truncate text-[11px]">{trendLabel}</span>
              )}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-hairline bg-canvas/70 text-slate-700',
              iconClassName
            )}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
    </Card>
  );
}
