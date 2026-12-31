import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Boxes,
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
import { CharacterPortrait } from './CharacterPortrait';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  playEmotionCue,
  playStamp,
  playWhoosh,
  speakScriptSegments,
  stopSpeaking,
  unlockAudio,
} from '@/lib/soundEngine';

const CAST_ORDER = ['budi', 'rina', 'siti', 'dimas'];

const CHARACTERS = {
  budi: {
    name: 'Budi',
    role: { id: 'Sales Lead', en: 'Sales Lead' },
    color: '#3B82F6',
    basePitch: 0.96,
    baseRate: 1.02,
    gender: 'male',
  },
  rina: {
    name: 'Rina',
    role: { id: 'Kepala Gudang', en: 'Warehouse Lead' },
    color: '#0EA5E9',
    basePitch: 1.12,
    baseRate: 1.04,
    gender: 'female',
  },
  siti: {
    name: 'Siti',
    role: { id: 'Keuangan', en: 'Finance Manager' },
    color: '#10B981',
    basePitch: 1.06,
    baseRate: 0.98,
    gender: 'female',
  },
  dimas: {
    name: 'Dimas',
    role: { id: 'Direktur', en: 'Director' },
    color: '#F59E0B',
    basePitch: 0.88,
    baseRate: 0.96,
    gender: 'male',
  },
};

const EMOTION_LABELS = {
  urgent: { id: 'Tegang', en: 'Urgent', color: '#F43F5E' },
  excited: { id: 'Antusias', en: 'Excited', color: '#3B82F6' },
  confident: { id: 'Mantap', en: 'Confident', color: '#0EA5E9' },
  clever: { id: 'Sigap', en: 'Sharp', color: '#F59E0B' },
  relieved: { id: 'Lega', en: 'Relieved', color: '#10B981' },
  proud: { id: 'Bangga', en: 'Proud', color: '#F59E0B' },
  calm: { id: 'Tenang', en: 'Calm', color: '#94A3B8' },
};

// Every scene contains phrase-level segments so intonation, pitch, rate, pause, and facial emotion match the script.
const STORY_SCENES = [
  {
    id: 'master',
    index: '01',
    time: '16:45',
    speaker: 'budi',
    emotion: 'urgent',
    icon: Database,
    accent: '#3B82F6',
    label: { id: 'Data Master', en: 'Master Data' },
    stamp: { id: 'SKU READY ✓', en: 'SKU READY ✓' },
    title: {
      id: 'Satu Sumber Kebenaran Data',
      en: 'Single Source of Truth',
    },
    segments: {
      id: [
        { text: 'Gawat!', emotion: 'urgent', pitchShift: 0.14, rateShift: 0.08, pauseAfter: 260 },
        { text: 'PT Nusantara minta 24 unit Server Rack sore ini juga.', emotion: 'urgent', pitchShift: 0.06, rateShift: 0.05, pauseAfter: 240 },
        { text: 'Untung semua SKU dan harga sudah rapi di Data Master!', emotion: 'relieved', pitchShift: 0.02, rateShift: -0.02, pauseAfter: 180 },
      ],
      en: [
        { text: 'Heads up!', emotion: 'urgent', pitchShift: 0.14, rateShift: 0.08, pauseAfter: 260 },
        { text: 'Nusantara Corp needs 24 Server Racks before 5 PM.', emotion: 'urgent', pitchShift: 0.05, rateShift: 0.04, pauseAfter: 240 },
        { text: 'Good thing every SKU and price is ready in Master Data!', emotion: 'relieved', pitchShift: 0.02, rateShift: -0.02, pauseAfter: 180 },
      ],
    },
  },
  {
    id: 'sales',
    index: '02',
    time: '16:46',
    speaker: 'budi',
    emotion: 'excited',
    icon: ShoppingBag,
    accent: '#2563EB',
    label: { id: 'Penjualan', en: 'Sales (SO)' },
    stamp: { id: 'PPN 11% OTOMATIS', en: 'AUTO VAT 11%' },
    title: {
      id: 'Order & Pajak Dihitung Server',
      en: 'Server-Verified Tax Engine',
    },
    segments: {
      id: [
        { text: 'Pesanan SO-0042 langsung ku-input.', spoken: 'Pesanan S O, nol nol empat dua, langsung ku-input.', emotion: 'confident', pitchShift: 0.02, rateShift: 0.0, pauseAfter: 220 },
        { text: 'Subtotal plus PPN 11% dihitung otomatis oleh server—', spoken: 'Subtotal plus PPN sebelas persen dihitung otomatis oleh server.', emotion: 'excited', pitchShift: 0.08, rateShift: 0.03, pauseAfter: 200 },
        { text: 'nol salah hitung!', emotion: 'proud', pitchShift: 0.12, rateShift: -0.04, pauseAfter: 180 },
      ],
      en: [
        { text: 'Order SO-0042 is logged.', spoken: 'Order S O zero zero four two is logged.', emotion: 'confident', pitchShift: 0.02, rateShift: 0.0, pauseAfter: 220 },
        { text: 'Subtotal and 11% VAT compute right on the server—', spoken: 'Subtotal and eleven percent VAT compute right on the server.', emotion: 'excited', pitchShift: 0.08, rateShift: 0.03, pauseAfter: 200 },
        { text: 'zero calculation mistakes!', emotion: 'proud', pitchShift: 0.12, rateShift: -0.04, pauseAfter: 180 },
      ],
    },
  },
  {
    id: 'inventory',
    index: '03',
    time: '16:47',
    speaker: 'rina',
    emotion: 'confident',
    icon: Boxes,
    accent: '#0EA5E9',
    label: { id: 'Inventori', en: 'Inventory' },
    stamp: { id: 'ACID LOCK', en: 'ACID LOCK' },
    title: {
      id: 'Transfer Stok Antar Gudang',
      en: 'Atomic Warehouse Transfer',
    },
    segments: {
      id: [
        { text: 'Tenang Bud!', emotion: 'confident', pitchShift: 0.04, rateShift: -0.04, pauseAfter: 240 },
        { text: 'Gudang Jakarta masih punya 120 unit.', spoken: 'Gudang Jakarta masih punya seratus dua puluh unit.', emotion: 'calm', pitchShift: 0.0, rateShift: 0.0, pauseAfter: 200 },
        { text: 'Aku transfer 24 unit ke Surabaya—sekali klik, anti stok minus!', emotion: 'clever', pitchShift: 0.08, rateShift: 0.04, pauseAfter: 180 },
      ],
      en: [
        { text: 'Relax, Budi!', emotion: 'confident', pitchShift: 0.04, rateShift: -0.04, pauseAfter: 240 },
        { text: 'Jakarta still has 120 units on hand.', emotion: 'calm', pitchShift: 0.0, rateShift: 0.0, pauseAfter: 200 },
        { text: 'Transferring 24 to Surabaya—one click, zero negative stock!', emotion: 'clever', pitchShift: 0.08, rateShift: 0.04, pauseAfter: 180 },
      ],
    },
  },
  {
    id: 'purchasing',
    index: '04',
    time: '16:48',
    speaker: 'rina',
    emotion: 'clever',
    icon: ClipboardCheck,
    accent: '#F59E0B',
    label: { id: 'Pembelian', en: 'Purchasing' },
    stamp: { id: 'GRN RECEIVED', en: 'GRN RECEIVED' },
    title: {
      id: 'PO & GRN Langsung Tambah Stok',
      en: 'Procurement-to-Stock Sync',
    },
    segments: {
      id: [
        { text: 'Eh, stok cadangan menipis nih!', emotion: 'urgent', pitchShift: 0.1, rateShift: 0.05, pauseAfter: 240 },
        { text: 'Begitu PO disetujui dan barang datang,', emotion: 'calm', pitchShift: 0.0, rateShift: 0.0, pauseAfter: 180 },
        { text: 'klik terima GRN—stok gudang langsung nambah sendiri!', emotion: 'excited', pitchShift: 0.1, rateShift: 0.04, pauseAfter: 180 },
      ],
      en: [
        { text: 'Wait, reserve stock is running low!', emotion: 'urgent', pitchShift: 0.1, rateShift: 0.05, pauseAfter: 240 },
        { text: 'Once the PO is approved and arrives,', emotion: 'calm', pitchShift: 0.0, rateShift: 0.0, pauseAfter: 180 },
        { text: 'click GRN—warehouse stock increments automatically!', emotion: 'excited', pitchShift: 0.1, rateShift: 0.04, pauseAfter: 180 },
      ],
    },
  },
  {
    id: 'finance',
    index: '05',
    time: '16:49',
    speaker: 'siti',
    emotion: 'relieved',
    icon: Scale,
    accent: '#10B981',
    label: { id: 'Keuangan', en: 'Finance' },
    stamp: { id: 'DEBIT = KREDIT', en: 'BALANCED ✓' },
    title: {
      id: 'Jurnal Double-Entry Terkunci',
      en: 'Balanced Double-Entry Ledger',
    },
    segments: {
      id: [
        { text: 'Faktur sudah terbit dan PPN pas.', emotion: 'calm', pitchShift: -0.02, rateShift: -0.03, pauseAfter: 220 },
        { text: 'Jurnal otomatis seimbang—Debit sama dengan Kredit.', emotion: 'confident', pitchShift: 0.03, rateShift: -0.02, pauseAfter: 240 },
        { text: 'Gak ada lagi drama lembur tutup buku!', emotion: 'relieved', pitchShift: 0.08, rateShift: 0.02, pauseAfter: 180 },
      ],
      en: [
        { text: 'Invoice issued and tax is exact.', emotion: 'calm', pitchShift: -0.02, rateShift: -0.03, pauseAfter: 220 },
        { text: 'The journal locks cleanly—Debit equals Credit.', emotion: 'confident', pitchShift: 0.03, rateShift: -0.02, pauseAfter: 240 },
        { text: 'No more late-night reconciliation!', emotion: 'relieved', pitchShift: 0.08, rateShift: 0.02, pauseAfter: 180 },
      ],
    },
  },
  {
    id: 'hr',
    index: '06',
    time: '16:50',
    speaker: 'dimas',
    emotion: 'proud',
    icon: Users,
    accent: '#A855F7',
    label: { id: 'Eksekutif', en: 'Executive' },
    stamp: { id: 'BERES < 17:00', en: 'ALL LIVE' },
    title: {
      id: 'Laba, Stok & Payroll Real-Time',
      en: 'Unified Executive Pulse',
    },
    segments: {
      id: [
        { text: 'Kerja bagus tim!', emotion: 'proud', pitchShift: 0.06, rateShift: -0.02, pauseAfter: 240 },
        { text: 'Laba bersih, stok multi-gudang, sampai payroll semuanya live.', emotion: 'confident', pitchShift: 0.0, rateShift: -0.02, pauseAfter: 240 },
        { text: 'NEXORA ERP—kerjaan beres sebelum jam lima!', emotion: 'excited', pitchShift: 0.1, rateShift: 0.0, pauseAfter: 200 },
      ],
      en: [
        { text: 'Outstanding work, team!', emotion: 'proud', pitchShift: 0.06, rateShift: -0.02, pauseAfter: 240 },
        { text: 'Net profit, warehouse stock, and payroll are all live.', emotion: 'confident', pitchShift: 0.0, rateShift: -0.02, pauseAfter: 240 },
        { text: 'NEXORA ERP—everything wrapped before five!', emotion: 'excited', pitchShift: 0.1, rateShift: 0.0, pauseAfter: 200 },
      ],
    },
  },
];

function VoiceEqualizer({ color, active }) {
  return (
    <div className="flex h-3.5 items-end gap-[2px] shrink-0" aria-hidden="true">
      {['animate-eq-1', 'animate-eq-2', 'animate-eq-3', 'animate-eq-4'].map((cls, i) => (
        <span
          key={i}
          className={cn('w-[2.5px] rounded-full origin-bottom', active ? cls : 'opacity-35')}
          style={{
            height: active ? '13px' : '4px',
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
    const items = [
      { code: 'SKU-ELK-01', label: 'Server Rack 42U', pct: 86, color: 'bg-blue-500' },
      { code: 'SKU-NET-14', label: 'Switch 48-Port', pct: 64, color: 'bg-sky-400' },
    ];
    return (
      <div className="space-y-2 font-mono text-[10px]">
        {items.map((item) => (
          <div key={item.code} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-200 truncate">{item.label}</span>
              <span className="text-slate-400 tabular-nums shrink-0">{item.pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className={cn('h-full rounded-full', item.color)} style={{ width: `${item.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (stageId === 'sales') {
    return (
      <div className="space-y-1.5 font-mono text-[10px]">
        <div className="flex justify-between text-slate-300">
          <span>{isEn ? 'Subtotal' : 'Subtotal'}</span>
          <span className="tabular-nums">15.000.000</span>
        </div>
        <div className="flex justify-between text-amber-300">
          <span>{isEn ? 'VAT 11%' : 'PPN 11%'}</span>
          <span className="tabular-nums">+1.650.000</span>
        </div>
        <div className="flex justify-between border-t border-white/10 pt-1 text-[11px] font-semibold text-white">
          <span>TOTAL</span>
          <span className="tabular-nums text-blue-300">Rp 16.650.000</span>
        </div>
      </div>
    );
  }

  if (stageId === 'inventory') {
    return (
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 font-mono text-[10px]">
        <div className="rounded border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-center">
          <p className="text-[9px] text-slate-400">WH-JKT</p>
          <p className="font-bold text-white tabular-nums">120 → 96</p>
        </div>
        <Lock className="h-3.5 w-3.5 text-sky-400 shrink-0" />
        <div className="rounded border border-sky-500/35 bg-sky-500/10 px-2.5 py-1.5 text-center">
          <p className="text-[9px] text-sky-200">WH-SBY</p>
          <p className="font-bold text-white tabular-nums">40 → 64</p>
        </div>
      </div>
    );
  }

  if (stageId === 'purchasing') {
    const heights = [38, 56, 48, 72, 88, 100];
    return (
      <div className="flex items-end gap-1.5 h-11">
        {heights.map((h, i) => (
          <div key={i} className="flex-1 flex flex-col justify-end h-full">
            <div
              className={cn(
                'w-full rounded-t-sm origin-bottom animate-bar-grow',
                i === heights.length - 1 ? 'bg-amber-400' : 'bg-white/25'
              )}
              style={{ height: `${h}%`, animationDelay: `${i * 65}ms` }}
            />
          </div>
        ))}
      </div>
    );
  }

  if (stageId === 'finance') {
    return (
      <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
        <div className="rounded border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
          <p className="text-[9px] text-slate-400">DEBIT</p>
          <p className="font-semibold text-white tabular-nums">16.650.000</p>
        </div>
        <div className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5">
          <p className="text-[9px] text-emerald-200">KREDIT</p>
          <p className="font-semibold text-emerald-300 tabular-nums">16.650.000</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
      <div className="rounded border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
        <p className="text-[9px] text-slate-400">{isEn ? 'PROFIT' : 'LABA BERSIH'}</p>
        <p className="font-semibold text-emerald-300 tabular-nums">+18.4%</p>
      </div>
      <div className="rounded border border-purple-500/30 bg-purple-500/10 px-2.5 py-1.5">
        <p className="text-[9px] text-purple-200">PAYROLL</p>
        <p className="font-semibold text-white tabular-nums">100% PAID</p>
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
  const [activeSegmentIdx, setActiveSegmentIdx] = useState(0);
  const [activeEmotion, setActiveEmotion] = useState('urgent');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  const timerRef = useRef(null);
  const scene = STORY_SCENES[activeIndex];
  const speaker = CHARACTERS[scene.speaker];
  const segments = isEn ? scene.segments.en : scene.segments.id;
  const emotionMeta = EMOTION_LABELS[activeEmotion] || EMOTION_LABELS.calm;

  const clearTimers = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const goToScene = useCallback(
    (nextIdx, withSfx = true) => {
      stopSpeaking();
      clearTimers();
      setActiveIndex(nextIdx);
      setActiveSegmentIdx(0);
      setActiveEmotion(STORY_SCENES[nextIdx].emotion);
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
      clearTimers();
    };
  }, []);

  // Synchronized phrase highlighting + emotion-aware voice-over playback
  useEffect(() => {
    clearTimers();
    stopSpeaking();
    setIsSpeaking(false);
    setActiveSegmentIdx(0);
    setActiveEmotion(scene.emotion);

    if (!playing) return undefined;

    if (soundEnabled) {
      playEmotionCue(scene.emotion);
      const started = speakScriptSegments({
        sceneId: scene.id,
        segments,
        language,
        basePitch: speaker.basePitch,
        baseRate: speaker.baseRate,
        gender: speaker.gender,
        onSegmentStart: (idx, seg) => {
          setActiveSegmentIdx(idx);
          if (seg.emotion) setActiveEmotion(seg.emotion);
        },
        onSpeakingChange: (speakingNow) => {
          setIsSpeaking(speakingNow);
        },
        onComplete: () => {
          setIsSpeaking(false);
          playStamp();
          timerRef.current = window.setTimeout(() => {
            setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
            setCycleKey((k) => k + 1);
          }, 800);
        },
      });

      if (!started) {
        // Fallback segment cycling if browser has no SpeechSynthesis
        let idx = 0;
        const step = () => {
          if (idx < segments.length - 1) {
            idx += 1;
            setActiveSegmentIdx(idx);
            setActiveEmotion(segments[idx].emotion || scene.emotion);
            timerRef.current = window.setTimeout(step, 1850);
          } else {
            timerRef.current = window.setTimeout(() => {
              setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
              setCycleKey((k) => k + 1);
            }, 1900);
          }
        };
        timerRef.current = window.setTimeout(step, 1850);
      }
    } else {
      // Silent mode: step through phrases cleanly in sync with 5.8s story bar
      let idx = 0;
      const stepMs = Math.floor(5400 / Math.max(1, segments.length));
      const step = () => {
        if (idx < segments.length - 1) {
          idx += 1;
          setActiveSegmentIdx(idx);
          setActiveEmotion(segments[idx].emotion || scene.emotion);
          timerRef.current = window.setTimeout(step, stepMs);
        } else {
          timerRef.current = window.setTimeout(() => {
            setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
            setCycleKey((k) => k + 1);
          }, stepMs);
        }
      };
      timerRef.current = window.setTimeout(step, stepMs);
    }

    return () => {
      clearTimers();
      stopSpeaking();
    };
  }, [activeIndex, playing, soundEnabled, language, scene, segments, speaker]);

  const handleToggleSound = () => {
    unlockAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
        setIsSpeaking(false);
      } else {
        setPlaying(true);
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
    <div className={cn('w-full space-y-5', compact ? 'text-white' : '')}>
      {/* 1. Segmented Story Progress Bars */}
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
              aria-label={`Scene ${s.index}: ${isEn ? s.label.en : s.label.id}`}
              onClick={() => goToScene(idx)}
              className="group py-1 cursor-pointer"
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
                      opacity: playing ? 1 : 0.6,
                    }}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 2. Episode Header & Clean Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-blue-300">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
            <span>
              {isEn ? 'EP. 01 // 4:45 PM OFFICE RUSH' : 'EP. 01 // DRAMA KANTOR 16:45'}
            </span>
          </div>
          <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold leading-snug text-white">
            {isEn
              ? 'Watch how the team saves the day.'
              : 'Begini cara tim bereskan order tanpa panik.'}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            className={cn(
              'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all',
              soundEnabled
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-blue-400/50 bg-blue-500/15 text-blue-200 hover:bg-blue-500/25'
            )}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>{isEn ? 'Sound On' : 'Suara Aktif'}</span>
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

      {/* 3. Cast Stage (4 Unique Animated Characters — Zero Overlap) */}
      <div className="grid grid-cols-4 gap-2.5">
        {CAST_ORDER.map((charId) => {
          const c = CHARACTERS[charId];
          const isActiveSpeaker = scene.speaker === charId;
          const sceneIdx = STORY_SCENES.findIndex((s) => s.speaker === charId);
          return (
            <button
              key={charId}
              type="button"
              onClick={() => sceneIdx >= 0 && goToScene(sceneIdx)}
              className={cn(
                'flex flex-col items-center gap-2 rounded-lg border p-2.5 transition-all duration-300',
                isActiveSpeaker
                  ? 'border-white/25 bg-white/[0.08]'
                  : 'border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.05]'
              )}
            >
              <CharacterPortrait
                characterId={charId}
                emotion={isActiveSpeaker ? activeEmotion : 'calm'}
                speaking={isActiveSpeaker && (isSpeaking || (playing && !soundEnabled))}
                active={isActiveSpeaker}
                className="h-12 w-12 sm:h-14 sm:w-14"
              />
              <div className="text-center min-w-0 w-full">
                <p
                  className={cn(
                    'text-xs font-semibold truncate',
                    isActiveSpeaker ? 'text-white' : 'text-slate-400'
                  )}
                >
                  {c.name}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-wider text-slate-500 truncate">
                  {isEn ? c.role.en : c.role.id}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Modern Dialogue Card (Cleanly Stacked Rows — ZERO Overlapping Badges) */}
      <div
        key={`card-${scene.id}-${cycleKey}`}
        className="rounded-xl border border-white/15 bg-[#0C1322]/95 p-5 space-y-4 animate-bubble-enter"
      >
        {/* Row A: Speaker Meta + Emotion Tag + Equalizer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: speaker.color }}
            />
            <span className="font-display text-sm font-bold text-white">
              {speaker.name}
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 truncate">
              {isEn ? speaker.role.en : speaker.role.id}
            </span>
            <span className="font-mono text-[10px] text-slate-500">{scene.time}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className="rounded border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest"
              style={{
                color: emotionMeta.color,
                borderColor: `${emotionMeta.color}44`,
                backgroundColor: `${emotionMeta.color}18`,
              }}
            >
              {isEn ? emotionMeta.en : emotionMeta.id}
            </span>
            <VoiceEqualizer
              color={speaker.color}
              active={isSpeaking || (playing && !soundEnabled)}
            />
          </div>
        </div>

        {/* Row B: Script Text with Live Phrase Sync Highlight */}
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-300 min-h-[56px]">
          “
          {segments.map((seg, idx) => {
            const isCurrent = idx === activeSegmentIdx;
            const isDone = idx < activeSegmentIdx;
            return (
              <span
                key={idx}
                className={cn(
                  'transition-colors duration-300 rounded px-0.5',
                  isCurrent && 'text-white font-medium bg-white/[0.08]',
                  isDone && 'text-slate-200',
                  !isCurrent && !isDone && 'text-slate-500'
                )}
              >
                {seg.text}
                {idx < segments.length - 1 ? ' ' : ''}
              </span>
            );
          })}
          ”
        </p>

        {/* Row C: Inline Stamp + Prev/Next Controls */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <span
            className="inline-flex items-center rounded border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest"
            style={{
              backgroundColor: `${scene.accent}18`,
              borderColor: `${scene.accent}55`,
              color: scene.accent,
            }}
          >
            {isEn ? scene.stamp.en : scene.stamp.id}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                goToScene((activeIndex - 1 + STORY_SCENES.length) % STORY_SCENES.length)
              }
              aria-label="Previous scene"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goToScene((activeIndex + 1) % STORY_SCENES.length)}
              aria-label="Next scene"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-white/[0.03] px-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-200 hover:border-white/30 hover:text-white transition-colors"
            >
              <span>{isEn ? 'Next' : 'Lanjut'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 5. Synchronized Live ERP Module Card */}
      <div
        key={`erp-${scene.id}-${cycleKey}`}
        className="grid gap-4 sm:grid-cols-5 items-center rounded-xl border border-white/10 bg-[#070B12] p-4 animate-reveal-up"
      >
        <div className="sm:col-span-3 space-y-1 min-w-0">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
            <span style={{ color: scene.accent }}>SCENE {scene.index}/06</span>
            <span>·</span>
            <span>{isEn ? scene.label.en : scene.label.id}</span>
          </div>
          <h3 className="font-display text-sm sm:text-base font-semibold text-white truncate">
            {isEn ? scene.title.en : scene.title.id}
          </h3>
        </div>
        <div className="sm:col-span-2">
          <StageVisual stageId={scene.id} language={language} />
        </div>
      </div>

      {/* 6. Clean Single-Row Chapter Pills */}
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
                'flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-left transition-all min-w-0',
                active
                  ? 'border-blue-400/60 bg-white/[0.09] text-white'
                  : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:border-white/25 hover:text-slate-200'
              )}
            >
              <Icon className="h-3 w-3 shrink-0" style={active ? { color: s.accent } : undefined} />
              <span className="truncate font-mono text-[10px] font-medium">
                {s.index} {isEn ? s.label.en : s.label.id}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
