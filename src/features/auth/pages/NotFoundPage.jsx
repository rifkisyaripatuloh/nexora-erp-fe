import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n';

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500 mb-4">
        <FileQuestion className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-semibold text-slate-900">
        {t('auth.notFoundTitle')}
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        {t('auth.notFoundDesc')}
      </p>
      <Button asChild className="mt-6">
        <Link to="/dashboard">{t('auth.backToDashboard')}</Link>
      </Button>
    </div>
  );
}
