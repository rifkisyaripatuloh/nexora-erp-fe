import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors',
  {
    variants: {
      variant: {
        default: 'border-blue-200 bg-blue-50/70 text-cobalt',
        secondary: 'border-hairline bg-canvas text-slate-600',
        success: 'border-emerald-200 bg-emerald-50/80 text-emerald-800',
        warning: 'border-amber-200 bg-amber-50/80 text-amber-800',
        danger: 'border-rose-200 bg-rose-50/80 text-rose-800',
        info: 'border-sky-200 bg-sky-50/80 text-sky-800',
        outline: 'border-hairline text-slate-700 bg-white',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant, ...props }) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
