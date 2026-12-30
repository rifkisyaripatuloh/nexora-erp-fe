import { Globe } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils';

export function LanguageSwitcher({ compact = false, className }) {
  const { language, setLanguage, t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn('gap-1.5 bg-white font-medium', className)}
          aria-label={t('app.languageLabel')}
        >
          <Globe className="h-4 w-4 text-slate-500" />
          <span className="uppercase text-xs tracking-wide">{language}</span>
          {!compact && (
            <span className="hidden md:inline text-xs text-slate-500">
              {language === 'id' ? t('app.indonesian') : t('app.english')}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem
          onClick={() => setLanguage('id')}
          className={cn(language === 'id' && 'bg-blue-50 text-blue-700 font-medium')}
        >
          <span>ID</span>
          <span className="ml-auto text-xs">{t('app.indonesian')}</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setLanguage('en')}
          className={cn(language === 'en' && 'bg-blue-50 text-blue-700 font-medium')}
        >
          <span>EN</span>
          <span className="ml-auto text-xs">{t('app.english')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
