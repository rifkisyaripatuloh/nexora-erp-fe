import { NexoraLogo } from './NexoraLogo';
import { useTranslation } from '@/i18n';

export function RouteLoader({ fullScreen = false }) {
  const { language } = useTranslation();

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-4 ${
        fullScreen ? 'min-h-screen bg-drafting-dark text-white' : 'min-h-[340px] text-slate-600'
      }`}
    >
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span
          className={`absolute inset-0 rounded-full border animate-pulse-ring ${
            fullScreen ? 'border-blue-400/40' : 'border-blue-600/25'
          }`}
        />
        <NexoraLogo
          className="h-9 w-9"
          monochrome={!fullScreen}
        />
      </div>
      <div className="w-36 space-y-1.5 text-center">
        <div
          className={`relative h-[2px] w-full overflow-hidden rounded-full ${
            fullScreen ? 'bg-white/15' : 'bg-slate-200'
          }`}
        >
          <div className="h-full w-1/2 bg-blue-600 animate-scan-line" />
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-70">
          {language === 'en' ? 'Loading Module' : 'Memuat Modul'}
        </p>
      </div>
    </div>
  );
}
