import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/i18n';

const STATUS_VARIANT_MAP = {
  ACTIVE: 'success',
  APPROVED: 'success',
  DELIVERED: 'success',
  RECEIVED: 'success',
  POSTED: 'success',
  PAID: 'success',
  PRESENT: 'success',
  IN: 'success',
  CONFIRMED: 'info',
  SHIPPED: 'info',
  INVOICED: 'info',
  TRANSFER: 'info',
  PROCESSED: 'info',
  PENDING: 'warning',
  PARTIAL: 'warning',
  LATE: 'warning',
  LEAVE: 'warning',
  ADJUSTMENT: 'warning',
  LOW_STOCK: 'warning',
  UNPAID: 'warning',
  DRAFT: 'secondary',
  INACTIVE: 'secondary',
  REJECTED: 'danger',
  OVERDUE: 'danger',
  CANCELLED: 'danger',
  ABSENT: 'danger',
  OUT: 'danger',
  OUT_OF_STOCK: 'danger',
};

export function StatusBadge({ status, label }) {
  const { t } = useTranslation();
  const normalized = String(status || '').toUpperCase();
  const variant = STATUS_VARIANT_MAP[normalized] || 'secondary';
  const displayText = label || (normalized ? t(`status.${normalized}`) : '-');

  return <Badge variant={variant}>{displayText}</Badge>;
}
