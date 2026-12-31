import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Database,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Scale,
  ShoppingBag,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  playPop,
  playStamp,
  playTick,
  playWhoosh,
  speakLine,
  stopSpeaking,
  unlockAudio,
} from '@/lib/soundEngine';

const CHARACTERS = {
  budi: {
    name: 'Budi',
    role: { id: 'Sales Lead', en: 'Sales Lead' },
    color: '#3B82F6',
    bg: 'bg-blue-500/15',
    border: 'border-blue-400/50',
    initials: 'BD',
    pitch: 0.96,
    rate: 1.05,
    gender: 'male',
  },
  rina: {
    name: 'Rina',
    role: { id: 'Kepala Gudang', en: 'Warehouse Lead' },
    color: '#0EA5E9',
    bg: 'bg-sky-500/15',
    border: 'border-sky-400/50',
    initials: 'RN',
    pitch: 1.14,
    rate: 1.08,
    gender: 'female',
  },
  siti: {
    name: 'Siti',
    role: { id: 'Manajer Keuangan', en: 'Finance Manager' },
    color: '#10B981',
    bg: 'bg-emerald-500/15',
    border: 'border-emerald-400/50',
    initials: 'ST',
    pitch: 1.08,
    rate: 1.02,
    gender: 'female',
  },
  dimas: {
    name: 'Dimas',
    role: { id: 'Direktur', en: 'Managing Director' },
    color: '#F59E0B',
    bg: 'bg-amber-500/15',
    border: 'border-amber-400/50',
    initials: 'DM',
    pitch: 0.88,
    rate: 0.98,
    gender: 'male',
  },
};

const STORY_SCENES = [
  {
    id: 'master',
    index: '01',
    time: '16:45',
    speaker: 'budi',
    icon: Database,
    accent: '#3B82F6',
    label: { id: 'Data Master', en: 'Master Data' },
    stamp: { id: 'SKU READY ✓', en: 'SKU READY ✓' },
    title: {
      id: 'Satu Sumber Kebenaran Data',
      en: 'Single Source of Operational Truth',
    },
    dialog: {
      id: 'Gawat! PT Nusantara butuh 24 unit Server Rack sore ini. Untung semua kode SKU dan harga sudah rapi di Data Master!',
      en: 'Heads up! Nusantara Corp needs 24 Server Racks before 5 PM. Good thing every SKU and price is indexed in Master Data!',
    },
  },
  {
    id: 'sales',
    index: '02',
    time: '16:46',
    speaker: 'budi',
    icon: ShoppingBag,
    accent: '#2563EB',
    label: { id: 'Penjualan', en: 'Sales (SO)' },
    stamp: { id: 'PPN 11% OTOMATIS', en: 'AUTO VAT 11%' },
    title: {
      id: 'Kalkulasi Order & Pajak Otomatis',
      en: 'Server-Verified Order & Tax Engine',
    },
    dialog: {
      id: 'Pesanan SO-0042 langsung ku-input. Subtotal plus PPN 11 persen otomatis dihitung server—nol salah ketik kalkulator!',
      en: 'SO-0042 is logged! Subtotal plus 11% VAT calculates automatically on the server—zero manual calculator mistakes!',
    },
  },
  {
    id: 'inventory',
    index: '03',
    time: '16:47',
    speaker: 'rina',
    icon: Boxes,
    accent: '#0EA5E9',
    label: { id: 'Inventori', en: 'Inventory' },
    stamp: { id: 'ACID LOCK', en: 'ACID LOCK' },
    title: {
      id: 'Transfer Stok Kilat Tanpa Selisih',
      en: 'Zero-Drift Multi-Warehouse Sync',
    },
    dialog: {
      id: 'Tenang Bud! Stok Jakarta masih 120 unit. Aku transfer 24 unit ke Surabaya sekarang—satu klik, anti stok minus!',
      en: 'Relax! Jakarta still has 120 units on hand. Transferring 24 to Surabaya right now—one click, zero negative stock!',
    },
  },
  {
    id: 'purchasing',
    index: '04',
    time: '16:48',
    speaker: 'rina',
    icon: ClipboardCheck,
    accent: '#F59E0B',
    label: { id: 'Pembelian', en: 'Purchasing' },
    stamp: { id: 'GRN RECEIVED', en: 'GRN RECEIVED' },
    title: {
      id: 'Pengadaan Langsung Menambah Stok',
      en: 'Direct Procurement-to-Stock Sync',
    },
    dialog: {
      id: 'Eh, stok cadangan menipis! Begitu PO di-approve dan barang datang, klik GRN—stok gudang langsung nambah sendiri.',
      en: 'Reserve stock is running low! Once the PO is approved and arrives, click GRN—warehouse inventory updates instantly.',
    },
  },
  {
    id: 'finance',
    index: '05',
    time: '16:49',
    speaker: 'siti',
    icon: Scale,
    accent: '#10B981',
    label: { id: 'Keuangan', en: 'Finance' },
    stamp: { id: 'DEBIT = KREDIT', en: 'BALANCED ✓' },
    title: {
      id: 'Pembukuan Double-Entry Terkunci',
      en: 'Balanced Double-Entry Accounting',
    },
    dialog: {
      id: 'Faktur terbit, PPN pas, dan jurnal otomatis seimbang Debit sama dengan Kredit. Gak ada lagi lembur tutup buku!',
      en: 'Invoice issued, tax verified, and Debit strictly equals Credit in the journal. No more late-night reconciliation!',
    },
  },
  {
    id: 'hr',
    index: '06',
    time: '16:50',
    speaker: 'dimas',
    icon: Users,
    accent: '#A855F7',
    label: { id: 'SDM & Eksekutif', en: 'HR & Executive' },
    stamp: { id: 'BERES < JAM 5', en: 'ALL LIVE' },
    title: {
      id: 'Laba, Stok, & Payroll di Satu Layar',
      en: 'Profit, Stock & Payroll in One Pulse',
    },
    dialog: {
      id: 'Luar biasa tim! Laba bersih, stok multi-gudang, sampai payroll semuanya live. NEXORA ERP—kerjaan beres sebelum jam lima!',
      en: 'Awesome work team! Net profit, multi-warehouse stock, and payroll are all live. NEXORA ERP—done before five!',
    },
  },
];

const TICKER_ITEMS = [
  'DRAMA KANTOR 16:45 // SOLVED',
  'ACID MYSQL TRANSACTIONS',
  'DOUBLE-ENTRY LEDGER',
  'JWT REFRESH ROTATION',
  'ZERO MANUAL EXCEL',
  'LIVE ID / EN VOICE-OVER',
  'SERVER-SIDE TAX 11%',
];

function CharacterAvatar({ characterId, speaking }) {
  const char = CHARACTERS[characterId] || CHARACTERS.budi;

  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      {speaking && (
        <span
          className="absolute inset-0 rounded-full border-2 animate-pulse-ring"
          style={{ borderColor: `${char.color}88` }}
        />
      )}
      <div
        className={cn(
          'relative flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform duration-300',
          char.bg,
          char.border,
          speaking && 'scale-105'
        )}
      >
        <span
          className="font-display text-xs font-bold tracking-wider"
          style={{ color: char.color }}
        >
          {char.initials}
        </span>
      </div>
      {/* Tiny status speaker dot */}
      <span
        className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#090D16] text-[8px]"
        style={{ backgroundColor: char.color }}
      >
        {speaking ? (
          <Volume2 className="h-2.5 w-2.5 text-white" />
        ) : (
          <CheckCircle2 className="h-2.5 w-2.5 text-white" />
        )}
      </span>
    </div>
  );
}

function VoiceEqualizer({ color, active }) {
  return (
    <div className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      {['animate-eq-1', 'animate-eq-2', 'animate-eq-3', 'animate-eq-4'].map((cls, i) => (
        <span
          key={i}
          className={cn(
            'w-[2.5px] rounded-full origin-bottom transition-all',
            active ? cls : 'h-1 opacity-40'
          )}
          style={{
            height: active ? '14px' : '4px',
            backgroundColor: color,
          }}
        />
      ))}
    </div>
  );
}

function StageVisual({ stageId, language }) {
  const isEn = language === 'en';

  if (stageId === 'master') {
    const bars = [
      { code: 'SKU-ELK-01', name: 'Server Rack 42U', pct: 86, color: 'bg-blue-500' },
      { code: 'SKU-NET-14', name: 'Managed Switch 48P', pct: 64, color: 'bg-sky-400' },
      { code: 'SKU-ACC-08', name: 'Fiber Transceiver', pct: 92, color: 'bg-emerald-400' },
    ];
    return (
      <div className="space-y-2.5 font-mono text-[10px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>{isEn ? 'CATALOG REGISTRY' : 'REGISTRI KATALOG'}</span>
          <span className="text-blue-400">LIVE</span>
        </div>
        {bars.map((item) => (
          <div key={item.code} className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-white/90 truncate pr-2">
                <span className="text-slate-500 mr-1.5">{item.code}</span>
                {item.name}
              </span>
              <span className="text-slate-300 tabular-nums">{item.pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={cn('h-full rounded-full transition-all duration-700', item.color)}
                style={{ width: `${item.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (stageId === 'sales') {
    return (
      <div className="space-y-2 font-mono text-[10px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>SO-202612-0042</span>
          <span className="text-blue-300 font-semibold">CONFIRMED</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>{isEn ? 'Subtotal (24 units)' : 'Subtotal (24 unit)'}</span>
          <span className="tabular-nums">Rp 15.000.000</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>{isEn ? 'VAT (11%)' : 'PPN Otomatis (11%)'}</span>
          <span className="tabular-nums text-amber-300">+ Rp 1.650.000</span>
        </div>
        <div className="flex justify-between border-t border-white/15 pt-1.5 text-[11px] font-semibold text-white">
          <span>TOTAL</span>
          <span className="tabular-nums text-blue-300">Rp 16.650.000</span>
        </div>
      </div>
    );
  }

  if (stageId === 'inventory') {
    return (
      <div className="space-y-2 font-mono text-[10px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>TRF-202612-881</span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <Lock className="h-2.5 w-2.5" /> ACID
          </span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
          <div className="rounded border border-white/10 bg-white/[0.04] p-2 text-center">
            <p className="text-[9px] text-slate-400">JKT</p>
            <p className="text-sm font-bold text-white tabular-nums">120→96</p>
          </div>
          <svg width="36" height="14" viewBox="0 0 36 14" fill="none">
            <line x1="2" y1="7" x2="30" y2="7" stroke="#38BDF8" strokeWidth="2" className="flow-dash" />
            <path d="M27 2.5L33 7L27 11.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="square" />
          </svg>
          <div className="rounded border border-sky-500/35 bg-sky-500/10 p-2 text-center">
            <p className="text-[9px] text-sky-200">SBY</p>
            <p className="text-sm font-bold text-white tabular-nums">40→64</p>
          </div>
        </div>
      </div>
    );
  }

  if (stageId === 'purchasing') {
    const heights = [40, 58, 52, 74, 88, 100];
    return (
      <div className="space-y-2 font-mono text-[10px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>PO-0019 → GRN-0019</span>
          <span className="text-amber-300 font-semibold">+180</span>
        </div>
        <div className="flex items-end gap-1.5 h-12 px-0.5">
          {heights.map((h, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end h-full">
              <div
                className={cn(
                  'w-full rounded-t-sm origin-bottom animate-bar-grow',
                  i === heights.length - 1 ? 'bg-amber-400' : 'bg-white/25'
                )}
                style={{ height: `${h}%`, animationDelay: `${i * 70}ms` }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stageId === 'finance') {
    return (
      <div className="space-y-2 font-mono text-[10px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>JRN-202612-0108</span>
          <span className="text-emerald-300 font-semibold">BALANCED</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded border border-white/10 bg-white/[0.04] p-2">
            <p className="text-[9px] text-slate-400">DEBIT</p>
            <p className="text-[11px] font-semibold text-white tabular-nums">16.650.000</p>
          </div>
          <div className="rounded border border-emerald-500/35 bg-emerald-500/10 p-2">
            <p className="text-[9px] text-emerald-200">KREDIT</p>
            <p className="text-[11px] font-semibold text-emerald-300 tabular-nums">16.650.000</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 font-mono text-[10px]">
      <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
        <span>EXEC // DASHBOARD</span>
        <span className="text-purple-300 font-semibold">REAL-TIME</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <div className="rounded border border-white/10 bg-white/[0.04] p-2">
          <p className="text-[9px] text-slate-400">{isEn ? 'NET PROFIT' : 'LABA BERSIH'}</p>
          <p className="text-[11px] font-semibold text-emerald-300 tabular-nums">+18.4%</p>
        </div>
        <div className="rounded border border-purple-500/30 bg-purple-500/10 p-2">
          <p className="text-[9px] text-purple-200">PAYROLL</p>
          <p className="text-[11px] font-semibold text-white tabular-nums">100% PAID</p>
        </div>
      </div>
    </div>
  );
}

export function ErpFlowShowcase({ compact = false }) {
  const { language } = useTranslation();
  const isEn = language === 'en';
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  const autoTimerRef = useRef(null);
  const scene = STORY_SCENES[activeIndex];
  const prevScene = activeIndex > 0 ? STORY_SCENES[activeIndex - 1] : null;
  const char = CHARACTERS[scene.speaker];
  const fullDialog = isEn ? scene.dialog.en : scene.dialog.id;

  const clearAutoTimer = () => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  };

  const goToScene = useCallback(
    (nextIdx, withSfx = true) => {
      stopSpeaking();
      clearAutoTimer();
      setActiveIndex(nextIdx);
      setCycleKey((k) => k + 1);
      if (withSfx && soundEnabled) {
        playWhoosh();
      }
    },
    [soundEnabled]
  );

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      clearAutoTimer();
    };
  }, []);

  // Typewriter animation + synchronized subtle typing SFX
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (prefersReduced) {
      setTypedText(fullDialog);
      return undefined;
    }

    setTypedText('');
    let cursor = 0;
    const speedMs = 24;

    if (soundEnabled) {
      playPop();
    }

    const interval = window.setInterval(() => {
      cursor += 1;
      setTypedText(fullDialog.slice(0, cursor));

      if (soundEnabled && cursor % 6 === 0 && cursor < fullDialog.length) {
        playTick();
      }

      if (cursor >= fullDialog.length) {
        window.clearInterval(interval);
        if (soundEnabled) {
          playStamp();
        }
      }
    }, speedMs);

    return () => window.clearInterval(interval);
  }, [fullDialog, cycleKey, soundEnabled]);

  // Voice-over + smart auto-advance
  useEffect(() => {
    clearAutoTimer();
    stopSpeaking();
    setIsSpeaking(false);

    if (!playing) return undefined;

    if (soundEnabled) {
      setIsSpeaking(true);
      const started = speakLine({
        text: fullDialog,
        language,
        pitch: char.pitch,
        rate: char.rate,
        gender: char.gender,
        onEnd: () => {
          setIsSpeaking(false);
          clearAutoTimer();
          autoTimerRef.current = window.setTimeout(() => {
            setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
            setCycleKey((k) => k + 1);
          }, 750);
        },
      });

      // Fallback timer if SpeechSynthesis is unavailable or silent
      if (!started) {
        setIsSpeaking(false);
        autoTimerRef.current = window.setTimeout(() => {
          setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
          setCycleKey((k) => k + 1);
        }, 5800);
      } else {
        // Hard safety guard in case browser doesn't trigger onend
        autoTimerRef.current = window.setTimeout(() => {
          setIsSpeaking(false);
          setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
          setCycleKey((k) => k + 1);
        }, 12000);
      }
    } else {
      autoTimerRef.current = window.setTimeout(() => {
        setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
        setCycleKey((k) => k + 1);
      }, 5800);
    }

    return () => {
      clearAutoTimer();
      stopSpeaking();
    };
  }, [activeIndex, playing, soundEnabled, fullDialog, language, char]);

  const handleToggleSound = () => {
    unlockAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
        setIsSpeaking(false);
      } else {
        setPlaying(true);
        playStamp();
      }
      return next;
    });
  };

  const handleReplay = () => {
    unlockAudio();
    setPlaying(true);
    goToScene(0, true);
  };

  return (
    <div className={cn('space-y-4', compact ? 'text-white' : '')}>
      {/* Segmented Stories Progress Bar (Reels / TikTok style) */}
      <div className="grid grid-cols-6 gap-1.5" role="tablist" aria-label="Story scenes">
        {STORY_SCENES.map((s, idx) => {
          const isActive = idx === activeIndex;
          const isPast = idx < activeIndex;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => goToScene(idx)}
              className="group h-3 flex items-center cursor-pointer"
              aria-label={`Scene ${s.index}: ${isEn ? s.label.en : s.label.id}`}
            >
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/15 group-hover:bg-white/25 transition-colors">
                {isPast && (
                  <div className="h-full w-full" style={{ backgroundColor: s.accent }} />
                )}
                {isActive && (
                  <div
                    key={`${cycleKey}-${playing}-${soundEnabled}`}
                    className={cn(
                      'h-full w-full',
                      playing && !soundEnabled ? 'animate-fill-story' : ''
                    )}
                    style={{
                      backgroundColor: s.accent,
                      opacity: playing ? 1 : 0.65,
                    }}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Header + Audio & Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-blue-300">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
            <span>
              {isEn ? 'EP. 01 // 4:45 PM OFFICE RUSH' : 'EP. 01 // DRAMA KANTOR 16:45'}
            </span>
          </div>
          <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold leading-tight text-white">
            {isEn
              ? 'Watch how the team saves the day.'
              : 'Begini cara tim bereskan order tanpa panik.'}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Primary Sound / Voice Toggle */}
          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            className={cn(
              'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all',
              soundEnabled
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.22)]'
                : 'border-blue-400/50 bg-blue-500/15 text-blue-200 hover:bg-blue-500/25'
            )}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>{isEn ? 'Sound On' : 'Suara Aktif'}</span>
                <VoiceEqualizer color="#6EE7B7" active={isSpeaking || typedText.length < fullDialog.length} />
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span>{isEn ? 'Enable Voice' : 'Putar Suara'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause story' : 'Play story'}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay story"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Viral Animated Dialogue Stage */}
      <div className="relative rounded-lg border border-white/15 bg-[#0C1322]/95 p-4 sm:p-5 space-y-4 overflow-hidden">
        {/* Blueprint corner crosshairs */}
        <span className="absolute top-2 left-2 h-2 w-2 border-t border-l border-white/25" />
        <span className="absolute top-2 right-2 h-2 w-2 border-t border-r border-white/25" />

        {/* Faded previous dialog line for Reels chat-thread feel */}
        {prevScene && (
          <div className="flex items-center gap-2.5 opacity-45 text-[11px] border-b border-white/[0.07] pb-2.5">
            <span
              className="font-mono font-semibold uppercase"
              style={{ color: CHARACTERS[prevScene.speaker].color }}
            >
              {CHARACTERS[prevScene.speaker].name}:
            </span>
            <p className="truncate text-slate-300">
              {isEn ? prevScene.dialog.en : prevScene.dialog.id}
            </p>
            <span className="ml-auto font-mono text-[10px] text-slate-500 shrink-0">
              {prevScene.time}
            </span>
          </div>
        )}

        {/* Active Speaker Dialog Bubble */}
        <div
          key={`dialog-${scene.id}-${cycleKey}`}
          className="flex items-start gap-3.5 animate-bubble-enter relative"
        >
          <CharacterAvatar
            characterId={scene.speaker}
            speaking={isSpeaking || typedText.length < fullDialog.length}
          />

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-white">
                {char.name}
              </span>
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider border"
                style={{
                  color: char.color,
                  borderColor: `${char.color}44`,
                  backgroundColor: `${char.color}18`,
                }}
              >
                {isEn ? char.role.en : char.role.id}
              </span>
              <span className="font-mono text-[10px] text-slate-500">{scene.time}</span>
              <div className="ml-auto hidden sm:block">
                <VoiceEqualizer
                  color={char.color}
                  active={isSpeaking || (playing && typedText.length < fullDialog.length)}
                />
              </div>
            </div>

            <div className="relative rounded-lg rounded-tl-none border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-100">
              <span>{typedText}</span>
              {typedText.length < fullDialog.length && (
                <span
                  className="ml-0.5 inline-block h-3.5 w-[2px] align-middle animate-pulse"
                  style={{ backgroundColor: char.color }}
                />
              )}

              {/* Viral Floating Keyword Stamp */}
              <span
                className="mt-2 sm:mt-0 sm:absolute sm:-top-3 sm:right-3 inline-flex items-center rounded border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest shadow-lg animate-stamp-pop"
                style={{
                  backgroundColor: '#090D16',
                  borderColor: scene.accent,
                  color: scene.accent,
                }}
              >
                {isEn ? scene.stamp.en : scene.stamp.id}
              </span>
            </div>
          </div>
        </div>

        {/* Live ERP Module Simulation linked to current dialogue */}
        <div
          key={`module-${scene.id}-${cycleKey}`}
          className="grid gap-3.5 sm:grid-cols-5 items-center rounded-md border border-white/10 bg-[#070B12] p-3.5 animate-reveal-up"
        >
          <div className="sm:col-span-3 space-y-1">
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">
              SCENE {scene.index} / 06 · {isEn ? scene.label.en : scene.label.id}
            </span>
            <h3 className="font-display text-sm sm:text-[15px] font-semibold text-white">
              {isEn ? scene.title.en : scene.title.id}
            </h3>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  goToScene((activeIndex - 1 + STORY_SCENES.length) % STORY_SCENES.length)
                }
                aria-label="Previous scene"
                className="inline-flex h-6 w-6 items-center justify-center rounded border border-white/10 text-slate-400 hover:border-white/30 hover:text-white transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => goToScene((activeIndex + 1) % STORY_SCENES.length)}
                aria-label="Next scene"
                className="inline-flex h-6 items-center gap-1 rounded border border-white/10 px-2 font-mono text-[10px] text-slate-300 hover:border-white/30 hover:text-white transition-colors"
              >
                <span>{isEn ? 'Next' : 'Lanjut'}</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="sm:col-span-2 rounded border border-white/[0.08] bg-white/[0.025] p-2.5">
            <StageVisual stageId={scene.id} language={language} />
          </div>
        </div>
      </div>

      {/* Compact Module Chapter Buttons */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {STORY_SCENES.map((s, idx) => {
          const Icon = s.icon;
          const active = idx === activeIndex;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => goToScene(idx)}
              className={cn(
                'flex flex-col items-start gap-1 rounded border px-2.5 py-2 text-left transition-all',
                active
                  ? 'border-blue-400/60 bg-white/[0.09] text-white'
                  : 'border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/25 hover:text-slate-200'
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span className="font-mono text-[9px] opacity-70">{s.index}</span>
                <Icon
                  className="h-3.5 w-3.5"
                  style={active ? { color: s.accent } : undefined}
                />
              </div>
              <span className="truncate w-full text-[10px] font-semibold">
                {isEn ? s.label.en : s.label.id}
              </span>
            </button>
          );
        })}
      </div>

      {/* Kinetic Spec Ticker */}
      <div className="relative overflow-hidden border-y border-white/10 py-2 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <div className="flex w-max animate-marquee gap-7 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2.5 whitespace-nowrap">
              <span className="h-1 w-1 rounded-full bg-blue-500" />
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
