import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export function FormField({ label, htmlFor, required, error, hint, className, children }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label htmlFor={htmlFor} className="inline-flex items-center gap-0.5">
          {label}
          {required && <span className="text-rose-500">*</span>}
        </Label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
