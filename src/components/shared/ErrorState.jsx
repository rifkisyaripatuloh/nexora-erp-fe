import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n';
import { getErrorMessage } from '@/lib/utils';

export function ErrorState({ error, title, description, onRetry }) {
  const { t } = useTranslation();
  const detail = error ? getErrorMessage(error, description || t('common.errorDesc')) : description;

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-xl border border-rose-100 bg-rose-50/40">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-3">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">
        {title || t('common.errorTitle')}
      </h3>
      <p className="mt-1 max-w-md text-xs text-slate-600">
        {detail || t('common.errorDesc')}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}
