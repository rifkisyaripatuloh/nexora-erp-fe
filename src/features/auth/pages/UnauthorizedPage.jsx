import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n';

export default function UnauthorizedPage() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-4">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-semibold text-slate-900">
        {t('auth.unauthorizedTitle')}
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        {t('auth.unauthorizedDesc')}
      </p>
      <Button asChild className="mt-6">
        <Link to="/dashboard">{t('auth.backToDashboard')}</Link>
      </Button>
    </div>
  );
}
