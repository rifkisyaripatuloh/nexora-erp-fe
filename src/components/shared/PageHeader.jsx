import { cn } from '@/lib/utils';

export function PageHeader({ title, subtitle, actions, className }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 mb-6 border-b border-hairline',
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-[3px] rounded-full bg-cobalt shrink-0" aria-hidden="true" />
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink-950">
            {title}
          </h1>
        </div>
        {subtitle && (
          <p className="mt-1.5 pl-3.5 text-sm text-slate-600">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          {actions}
        </div>
      )}
    </div>
  );
}
