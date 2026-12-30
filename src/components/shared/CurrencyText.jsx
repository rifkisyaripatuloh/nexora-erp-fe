import { useTranslation } from '@/i18n';
import { formatCurrency } from '@/lib/formatters';
import { cn } from '@/lib/utils';

export function CurrencyText({ value, currency = 'IDR', className }) {
  const { language } = useTranslation();
  return (
    <span className={cn('tabular-nums whitespace-nowrap', className)}>
      {formatCurrency(value, language, currency)}
    </span>
  );
}
