import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Menu,
  PlayCircle,
  Search,
  UserCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SystemShowcaseModal } from '@/components/shared/SystemShowcaseModal';
import { NAV_SECTIONS } from '@/config/navigation';
import { usePermissions } from '@/hooks/usePermissions';
import { useUiStore } from '@/stores/uiStore';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { authService } from '@/services/auth.service';
import { useTranslation } from '@/i18n';

export function Topbar() {
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const { user, can } = usePermissions();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const setMobileSidebarOpen = useUiStore((state) => state.setMobileSidebarOpen);
  const [quickQuery, setQuickQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const flatNavItems = useMemo(
    () =>
      NAV_SECTIONS.flatMap((section) => section.items).filter((item) =>
        can(item.permission)
      ),
    [can]
  );

  const matchedItems = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    return flatNavItems.filter((item) =>
      t(item.labelKey).toLowerCase().includes(q)
    );
  }, [quickQuery, flatNavItems, t]);

  const handleLogout = async () => {
    const refreshToken = useAuthStore.getState().refreshToken;
    try {
      await authService.logout(refreshToken);
    } catch {
      // Clear local session even if backend token already expired
    } finally {
      clearAuth();
      toast.success(t('auth.logout'));
      navigate('/login', { replace: true });
    }
  };

  const initials = (user?.name || 'NX')
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-hairline bg-white/85 px-4 sm:px-6 backdrop-blur-md no-print">
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="relative hidden sm:block w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
              placeholder={t('topbar.searchPlaceholder')}
              className="pl-9 pr-10 bg-canvas/70 border-hairline focus-visible:bg-white h-9 text-sm"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-hairline bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              /
            </span>
            {searchFocused && matchedItems.length > 0 && (
              <div className="absolute left-0 right-0 top-11 z-40 rounded-md border border-hairline bg-white p-1 shadow-lg">
                {matchedItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onMouseDown={() => {
                        navigate(item.path);
                        setQuickQuery('');
                      }}
                      className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-left text-sm text-slate-700 hover:bg-canvas"
                    >
                      <Icon className="h-4 w-4 text-slate-400" />
                      <span>{t(item.labelKey)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Interactive ERP Architecture Tour Trigger */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTourOpen(true)}
            className="gap-1.5 border-hairline bg-canvas/60 hover:bg-ink-950 hover:text-white hover:border-ink-950 transition-colors"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            <span className="hidden md:inline font-mono text-[11px] uppercase tracking-wider">
              {language === 'en' ? 'Flow Tour' : 'Alur Sistem'}
            </span>
          </Button>

          <LanguageSwitcher compact />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('topbar.notifications')}
              >
                <Bell className="h-4 w-4 text-slate-600" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>{t('topbar.notifications')}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="px-3 py-4 text-center text-xs text-slate-500">
                {t('topbar.noNotifications')}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/inventory')}>
                {t('topbar.lowStockNotice')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2.5 rounded-md border border-hairline bg-white py-1 pl-1 pr-2.5 hover:border-slate-300 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded bg-ink-950 font-mono text-[11px] font-semibold text-white">
                  {initials}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-semibold text-ink-950 max-w-[130px] truncate">
                    {user?.name || 'User'}
                  </p>
                  <p className="font-mono text-[9px] uppercase tracking-wider text-slate-500 max-w-[130px] truncate">
                    {user?.role || 'STAFF'}
                  </p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <p className="text-sm font-medium text-slate-900 truncate">
                  {user?.name || '-'}
                </p>
                <p className="text-xs font-normal text-slate-500 truncate">
                  {user?.email || '-'}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/profile')}>
                <UserCircle2 className="h-4 w-4 text-slate-500" />
                <span>{t('auth.profile')}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="text-rose-600 focus:bg-rose-50 focus:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                <span>{t('auth.logout')}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <SystemShowcaseModal open={tourOpen} onOpenChange={setTourOpen} />
    </>
  );
}
