import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { NAV_SECTIONS } from '@/config/navigation';
import { usePermissions } from '@/hooks/usePermissions';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/i18n';
import { NexoraLogo } from '@/components/shared/NexoraLogo';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export function Sidebar() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const mobileOpen = useUiStore((state) => state.mobileSidebarOpen);
  const setMobileOpen = useUiStore((state) => state.setMobileSidebarOpen);

  const visibleSections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => can(item.permission)),
  })).filter((section) => section.items.length > 0);

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-ink-950 text-slate-300 border-r border-white/[0.07]">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-white/[0.07] px-4',
          collapsed && !isMobile ? 'justify-center' : 'justify-between'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <NexoraLogo className="h-8 w-8" />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold tracking-[0.12em] text-white">
                NEXORA <span className="text-blue-400 font-medium">ERP</span>
              </p>
              <p className="truncate font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">
                Enterprise Suite
              </p>
            </div>
          )}
        </div>

        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {visibleSections.map((section, sectionIdx) => (
          <div key={section.key}>
            {(!collapsed || isMobile) && (
              <div className="mb-2 flex items-center gap-2 px-2.5">
                <span className="font-mono text-[9px] text-slate-600 tabular-nums">
                  {String(sectionIdx + 1).padStart(2, '0')}
                </span>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
                  {t(section.labelKey)}
                </p>
              </div>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const linkEl = (
                  <NavLink
                    to={item.path}
                    onClick={() => isMobile && setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'relative flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] font-medium transition-all',
                        collapsed && !isMobile && 'justify-center px-0',
                        isActive
                          ? 'bg-white/[0.08] text-white before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[2.5px] before:rounded-r before:bg-blue-500'
                          : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(!collapsed || isMobile) && (
                      <span className="truncate">{t(item.labelKey)}</span>
                    )}
                  </NavLink>
                );

                return (
                  <li key={item.key}>
                    {collapsed && !isMobile ? (
                      <Tooltip delayDuration={150}>
                        <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                        <TooltipContent side="right">
                          {t(item.labelKey)}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      linkEl
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer status & collapse toggle */}
      {!isMobile && (
        <div className="border-t border-white/[0.07] p-3 space-y-2">
          {!collapsed && (
            <div className="flex items-center gap-2 rounded border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5 font-mono text-[10px] text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="truncate">API // ONLINE</span>
            </div>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex w-full items-center justify-center gap-2 rounded-md px-2.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400 hover:bg-white/[0.06] hover:text-white transition-colors"
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>{t('common.back')}</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-all duration-200 no-print',
          collapsed ? 'lg:w-[72px]' : 'lg:w-[252px]'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-ink-950/70 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-[264px] shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
