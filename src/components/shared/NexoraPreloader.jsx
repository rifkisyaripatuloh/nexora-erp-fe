import { useEffect, useState } from 'react';
import { NexoraLogo } from './NexoraLogo';
import { useTranslation } from '@/i18n';

const BOOT_STEPS = [
  { threshold: 0, key: 'preloader.step1', fallbackId: 'Menginisialisasi inti arsitektur', fallbackEn: 'Initializing core architecture' },
  { threshold: 34, key: 'preloader.step2', fallbackId: 'Menyinkronkan buku besar & inventori', fallbackEn: 'Syncing ledger & inventory kernel' },
  { threshold: 68, key: 'preloader.step3', fallbackId: 'Memverifikasi modul RBAC & antarmuka', fallbackEn: 'Verifying RBAC & executive workspace' },
  { threshold: 94, key: 'preloader.step4', fallbackId: 'Sistem siap digunakan', fallbackEn: 'System ready' },
];

export function NexoraPreloader({ onComplete, duration = 1450 }) {
  const { language, t } = useTranslation();
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);

  const finish = () => {
    setProgress(100);
    setExiting(true);
    window.setTimeout(() => {
      setHidden(true);
      onComplete?.();
    }, 680);
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (prefersReduced) {
      setHidden(true);
      onComplete?.();
      return undefined;
    }

    let rafId;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = now - start;
      const ratio = Math.min(elapsed / duration, 1);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        window.setTimeout(finish, 180);
      }
    };

    rafId = requestAnimationFrame(tick);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        cancelAnimationFrame(rafId);
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration]);

  if (hidden) return null;

  const activeStep =
    [...BOOT_STEPS].reverse().find((s) => progress >= s.threshold) || BOOT_STEPS[0];
  const stepLabel = t(activeStep.key) !== activeStep.key
    ? t(activeStep.key)
    : language === 'en'
      ? activeStep.fallbackEn
      : activeStep.fallbackId;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading NEXORA ERP"
      className={`fixed inset-0 z-[100] flex flex-col justify-between bg-drafting-dark text-white select-none ${
        exiting ? 'preloader-exit pointer-events-none' : 'preloader-active'
      }`}
    >
      {/* Subtle architectural vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(29,78,216,0.14),transparent_62%)]" />

      {/* Top registration bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-5 border-b border-white/[0.07]">
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
          <span>NEXORA // OS 2.4</span>
        </div>
        <button
          type="button"
          onClick={finish}
          className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400 hover:text-white border border-white/10 hover:border-white/30 rounded px-2.5 py-1 transition-colors"
        >
          {language === 'en' ? 'Skip' : 'Lewati'}
        </button>
      </div>

      {/* Center geometric prism & kinetic counter */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6">
        <div className="relative mb-8 flex h-28 w-28 items-center justify-center">
          {/* Corner drafting crosshairs */}
          <span className="absolute top-0 left-0 h-3 w-3 border-t border-l border-blue-400/60" />
          <span className="absolute top-0 right-0 h-3 w-3 border-t border-r border-blue-400/60" />
          <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-blue-400/60" />
          <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-blue-400/60" />

          {/* Expanding precision pulse ring */}
          <span className="absolute h-20 w-20 rounded-full border border-blue-500/35 animate-pulse-ring" />

          {/* Self-drawing brand prism */}
          <NexoraLogo className="h-16 w-16" animated />
        </div>

        <div className="text-center space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.18em] text-white">
            NEXORA <span className="text-blue-400 font-medium">ERP</span>
          </h1>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-slate-400 min-h-[18px]">
            {stepLabel}
          </p>
        </div>

        {/* Hairline progress rail */}
        <div className="mt-10 w-full max-w-xs space-y-2.5">
          <div className="relative h-[2px] w-full overflow-hidden bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-blue-600 via-blue-400 to-cyan-300 transition-[width] duration-75 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
            <span className="tracking-widest uppercase">
              {language === 'en' ? 'Kernel Boot' : 'Memuat Modul'}
            </span>
            <span className="tabular-nums text-white font-semibold">
              {String(progress).padStart(3, '0')}%
            </span>
          </div>
        </div>
      </div>

      {/* Bottom telemetry bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4 border-t border-white/[0.07] font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <span>ACID · DOUBLE-ENTRY · RBAC</span>
        <span className="hidden sm:inline">ID / EN LOCALIZED</span>
      </div>
    </div>
  );
}
