import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Lock,
  Pause,
  Play,
  Scale,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils';

const STAGES = [
  {
    id: 'master',
    index: '01',
    icon: Database,
    accent: '#3B82F6',
    label: { id: 'Data Master', en: 'Master Data' },
    tag: { id: 'SKU · Gudang · Mitra', en: 'SKU · Warehouse · Partners' },
    title: {
      id: 'Satu Sumber Kebenaran Data',
      en: 'Single Source of Operational Truth',
    },
    desc: {
      id: 'Katalog produk, satuan, pelanggan, pemasok, dan kapasitas multi-gudang terindeks rapi dengan validasi skema ketat.',
      en: 'Products, units, customers, suppliers, and multi-warehouse capacities indexed with strict schema validation.',
    },
  },
  {
    id: 'sales',
    index: '02',
    icon: ShoppingBag,
    accent: '#2563EB',
    label: { id: 'Penjualan', en: 'Sales (SO)' },
    tag: { id: 'SO · PPN 11% · Faktur', en: 'SO · VAT 11% · Invoice' },
    title: {
      id: 'Kalkulasi Order & Pajak Otomatis',
      en: 'Server-Verified Order & Tax Engine',
    },
    desc: {
      id: 'Setiap pesanan penjualan dihitung ulang otomatis di sisi server lengkap dengan PPN 11%, termin bayar, dan konversi faktur.',
      en: 'Every sales order recalculates subtotal, 11% VAT, and invoice balance securely on the server side.',
    },
  },
  {
    id: 'inventory',
    index: '03',
    icon: Boxes,
    accent: '#0EA5E9',
    label: { id: 'Inventori', en: 'Inventory' },
    tag: { id: 'Mutasi · Transfer · ACID', en: 'Ledger · Transfer · ACID' },
    title: {
      id: 'Kontrol Stok Tanpa Selisih',
      en: 'Zero-Drift Multi-Warehouse Stock',
    },
    desc: {
      id: 'Transfer antar gudang berjalan atomik dalam transaksi MySQL dengan proteksi anti-stok-negatif real-time.',
      en: 'Inter-warehouse transfers execute inside atomic MySQL transactions with negative-stock prevention.',
    },
  },
  {
    id: 'purchasing',
    index: '04',
    icon: ClipboardCheck,
    accent: '#F59E0B',
    label: { id: 'Pembelian', en: 'Purchasing' },
    tag: { id: 'PO · GRN · AP', en: 'PO · GRN · AP' },
    title: {
      id: 'Pengadaan Langsung Menambah Stok',
      en: 'Direct Procurement-to-Stock Sync',
    },
    desc: {
      id: 'Saat Pesanan Pembelian (PO) diterima lewat GRN, stok gudang tujuan dan kartu mutasi langsung bertambah otomatis.',
      en: 'Receiving an approved PO via Goods Receipt (GRN) automatically increments warehouse stock and ledger history.',
    },
  },
  {
    id: 'finance',
    index: '05',
    icon: Scale,
    accent: '#10B981',
    label: { id: 'Keuangan', en: 'Finance' },
    tag: { id: 'COA · Jurnal · Laba Rugi', en: 'COA · Journal · P&L' },
    title: {
      id: 'Pembukuan Double-Entry Terkunci',
      en: 'Balanced Double-Entry Accounting',
    },
    desc: {
      id: 'Jurnal umum menolak entri tidak seimbang dan langsung memperbarui saldo Buku Besar, Neraca, serta Laba Rugi saat diposting.',
      en: 'Journals enforce Debit = Credit before posting directly into the General Ledger, Balance Sheet, and P&L.',
    },
  },
  {
    id: 'hr',
    index: '06',
    icon: Users,
    accent: '#A855F7',
    label: { id: 'SDM & Gaji', en: 'HR & Payroll' },
    tag: { id: 'Absensi · Cuti · Payroll', en: 'Attendance · Leave · Pay' },
    title: {
      id: 'Siklus SDM Terintegrasi Penuh',
      en: 'End-to-End People Operations',
    },
    desc: {
      id: 'Dari catatan kehadiran harian, alur persetujuan cuti berjenjang, hingga perhitungan gaji bersih bulanan yang siap ekspor.',
      en: 'From daily attendance logs and role-gated leave approvals to automated net monthly payroll calculation.',
    },
  },
];

const TICKER_ITEMS = [
  'ACID MYSQL TRANSACTIONS',
  'DOUBLE-ENTRY LEDGER',
  'JWT REFRESH ROTATION',
  'RBAC 6 PERMISSION TIERS',
  'LIVE ID / EN LOCALIZATION',
  'REAL-TIME AUDIT TRAIL',
  'SERVER-SIDE TAX 11%',
  'MULTI-WAREHOUSE SYNC',
];

function StageVisual({ stageId, language }) {
  const isEn = language === 'en';

  if (stageId === 'master') {
    const bars = [
      { code: 'SKU-ELK-01', name: 'Server Rack 42U', pct: 86, color: 'bg-blue-500' },
      { code: 'SKU-NET-14', name: 'Managed Switch 48P', pct: 64, color: 'bg-sky-400' },
      { code: 'SKU-ACC-08', name: 'Fiber Transceiver', pct: 92, color: 'bg-emerald-400' },
    ];
    return (
      <div className="space-y-3 font-mono text-[11px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>{isEn ? 'CATALOG REGISTRY' : 'REGISTRI KATALOG'}</span>
          <span className="text-blue-400">INDEXED · LIVE</span>
        </div>
        {bars.map((item, i) => (
          <div key={item.code} className="space-y-1.5" style={{ animationDelay: `${i * 90}ms` }}>
            <div className="flex items-center justify-between">
              <span className="text-white/90">
                <span className="text-slate-500 mr-2">{item.code}</span>
                {item.name}
              </span>
              <span className="text-slate-300 tabular-nums">{item.pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={cn('h-full rounded-full origin-left transition-all duration-700', item.color)}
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
      <div className="space-y-2.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>SO-202612-0042</span>
          <span className="inline-flex items-center gap-1 rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] text-blue-300 border border-blue-500/30">
            <CheckCircle2 className="h-2.5 w-2.5" /> CONFIRMED
          </span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>{isEn ? 'Subtotal (3 items)' : 'Subtotal (3 item)'}</span>
          <span className="tabular-nums">Rp 15.000.000</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>{isEn ? 'VAT / Tax (11%)' : 'PPN Otomatis (11%)'}</span>
          <span className="tabular-nums text-amber-300">+ Rp 1.650.000</span>
        </div>
        <div className="flex justify-between border-t border-white/15 pt-2 text-xs font-semibold text-white">
          <span>{isEn ? 'GRAND TOTAL' : 'TOTAL AKHIR'}</span>
          <span className="tabular-nums text-blue-300">Rp 16.650.000</span>
        </div>
      </div>
    );
  }

  if (stageId === 'inventory') {
    return (
      <div className="space-y-3 font-mono text-[11px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>TRF-202612-881</span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <Lock className="h-2.5 w-2.5" /> ACID LOCK
          </span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="rounded border border-white/10 bg-white/[0.04] p-2.5 text-center">
            <p className="text-[10px] text-slate-400">WH-JAKARTA</p>
            <p className="mt-1 text-base font-bold text-white tabular-nums">120</p>
            <p className="text-[10px] text-rose-400 tabular-nums">−24 UNIT</p>
          </div>
          <div className="flex flex-col items-center gap-1">
            <svg width="54" height="14" viewBox="0 0 54 14" fill="none">
              <line
                x1="2"
                y1="7"
                x2="48"
                y2="7"
                stroke="#38BDF8"
                strokeWidth="2"
                className="flow-dash"
              />
              <path d="M44 2L51 7L44 12" stroke="#38BDF8" strokeWidth="2" strokeLinecap="square" />
            </svg>
            <span className="text-[9px] text-sky-300 uppercase">sync</span>
          </div>
          <div className="rounded border border-sky-500/30 bg-sky-500/10 p-2.5 text-center">
            <p className="text-[10px] text-sky-200">WH-SURABAYA</p>
            <p className="mt-1 text-base font-bold text-white tabular-nums">64</p>
            <p className="text-[10px] text-emerald-400 tabular-nums">+24 UNIT</p>
          </div>
        </div>
      </div>
    );
  }

  if (stageId === 'purchasing') {
    const heights = [45, 62, 54, 78, 90, 100];
    return (
      <div className="space-y-3 font-mono text-[11px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>PO-0019 → GRN-0019</span>
          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300 border border-amber-500/30">
            RECEIVED
          </span>
        </div>
        <div className="flex items-end gap-2 h-16 px-1">
          {heights.map((h, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end h-full">
              <div
                className={cn(
                  'w-full rounded-t-sm origin-bottom animate-bar-grow',
                  i === heights.length - 1 ? 'bg-amber-400' : 'bg-white/25'
                )}
                style={{ height: `${h}%`, animationDelay: `${i * 75}ms` }}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>{isEn ? 'Inbound Verified' : 'Barang Diverifikasi'}</span>
          <span className="text-emerald-400">+180 UNIT STOCKED</span>
        </div>
      </div>
    );
  }

  if (stageId === 'finance') {
    return (
      <div className="space-y-2.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>JRN-202612-0108</span>
          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300 border border-emerald-500/30">
            <CheckCircle2 className="h-2.5 w-2.5" /> BALANCED
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded border border-white/10 bg-white/[0.04] p-2.5">
            <p className="text-[10px] text-slate-400">DEBIT · 1103</p>
            <p className="mt-1 text-xs font-semibold text-white tabular-nums">Rp 16.650.000</p>
          </div>
          <div className="rounded border border-emerald-500/30 bg-emerald-500/10 p-2.5">
            <p className="text-[10px] text-emerald-200">KREDIT · 4101</p>
            <p className="mt-1 text-xs font-semibold text-emerald-300 tabular-nums">Rp 16.650.000</p>
          </div>
        </div>
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 bg-blue-400 float-left" />
          <div className="h-full w-1/2 bg-emerald-400 float-right" />
        </div>
      </div>
    );
  }

  // HR & Payroll
  return (
    <div className="space-y-2.5 font-mono text-[11px]">
      <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
        <span>PAYROLL · 12/2026</span>
        <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-300 border border-purple-500/30">
          PROCESSED
        </span>
      </div>
      <div className="space-y-1.5 text-slate-300">
        <div className="flex justify-between">
          <span>{isEn ? 'Base Salary' : 'Gaji Pokok'}</span>
          <span className="tabular-nums">Rp 12.000.000</span>
        </div>
        <div className="flex justify-between">
          <span>{isEn ? 'Allowances' : 'Tunjangan'}</span>
          <span className="tabular-nums text-emerald-400">+ Rp 2.500.000</span>
        </div>
        <div className="flex justify-between">
          <span>{isEn ? 'Deductions' : 'Potongan'}</span>
          <span className="tabular-nums text-rose-400">− Rp 750.000</span>
        </div>
      </div>
      <div className="flex justify-between border-t border-white/15 pt-2 text-xs font-semibold text-white">
        <span>{isEn ? 'NET SALARY' : 'GAJI BERSIH'}</span>
        <span className="tabular-nums text-purple-300">Rp 13.750.000</span>
      </div>
    </div>
  );
}

export function ErpFlowShowcase({ compact = false }) {
  const { language } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [cycleKey, setCycleKey] = useState(0);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STAGES.length);
      setCycleKey((k) => k + 1);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [playing]);

  const active = STAGES[activeIndex];
  const isEn = language === 'en';
  const ActiveIcon = active.icon;

  const handleSelect = (idx) => {
    setActiveIndex(idx);
    setCycleKey((k) => k + 1);
  };

  return (
    <div className={cn('space-y-6', compact ? 'text-white' : '')}>
      {/* Section Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-blue-300">
            <span className="h-[1px] w-6 bg-blue-500" />
            <span>
              {isEn ? 'INTERACTIVE ARCHITECTURE' : 'ARSITEKTUR OPERASIONAL'}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight tracking-tight text-white">
            {isEn
              ? 'One atomic pulse from order to ledger.'
              : 'Satu alur atomik dari pesanan hingga buku besar.'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause animation' : 'Play animation'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      </div>

      {/* Connected 6-Module Node Grid with kinetic SVG lines */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isActive = idx === activeIndex;
          const isPassed = idx < activeIndex;

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => handleSelect(idx)}
              className={cn(
                'group relative rounded-md border p-3 text-left transition-all duration-300 overflow-hidden',
                isActive
                  ? 'border-blue-400/70 bg-white/[0.09] shadow-[0_0_24px_rgba(37,99,235,0.18)]'
                  : 'border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]'
              )}
            >
              {/* Active progress rail at top of card */}
              <div className="absolute inset-x-0 top-0 h-[2px] bg-white/5">
                {isActive && (
                  <div
                    key={cycleKey}
                    className={cn(
                      'h-full w-full',
                      playing ? 'animate-fill-rail' : ''
                    )}
                    style={{ backgroundColor: stage.accent }}
                  />
                )}
                {isPassed && (
                  <div
                    className="h-full w-full opacity-55"
                    style={{ backgroundColor: stage.accent }}
                  />
                )}
              </div>

              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] tracking-widest text-slate-400">
                  {stage.index}
                </span>
                <Icon
                  className={cn(
                    'h-4 w-4 transition-colors',
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                  )}
                  style={isActive ? { color: stage.accent } : undefined}
                />
              </div>
              <p className="text-xs font-semibold text-white truncate">
                {isEn ? stage.label.en : stage.label.id}
              </p>
              <p className="mt-0.5 text-[10px] font-mono text-slate-400 truncate">
                {isEn ? stage.tag.en : stage.tag.id}
              </p>
            </button>
          );
        })}
      </div>

      {/* Animated Detail Panel (live micro-simulation) */}
      <div
        key={`${active.id}-${cycleKey}`}
        className="relative rounded-lg border border-white/15 bg-[#0D1424]/90 p-5 backdrop-blur-sm animate-reveal-up overflow-hidden"
      >
        {/* Corner blueprint marks */}
        <span className="absolute top-2 left-2 h-2 w-2 border-t border-l border-white/25" />
        <span className="absolute top-2 right-2 h-2 w-2 border-t border-r border-white/25" />
        <span className="absolute bottom-2 left-2 h-2 w-2 border-b border-l border-white/25" />
        <span className="absolute bottom-2 right-2 h-2 w-2 border-b border-r border-white/25" />

        <div className="grid gap-5 sm:grid-cols-5 items-center">
          <div className="sm:col-span-3 space-y-2">
            <div className="flex items-center gap-2">
              <div
                className="flex h-7 w-7 items-center justify-center rounded border border-white/15"
                style={{ backgroundColor: `${active.accent}22`, color: active.accent }}
              >
                <ActiveIcon className="h-3.5 w-3.5" />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                STEP {active.index} / 06
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-white">
              {isEn ? active.title.en : active.title.id}
            </h3>
            <p className="text-xs leading-relaxed text-slate-300">
              {isEn ? active.desc.en : active.desc.id}
            </p>
            <button
              type="button"
              onClick={() => handleSelect((activeIndex + 1) % STAGES.length)}
              className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-blue-300 hover:text-white transition-colors"
            >
              <span>{isEn ? 'Next stage' : 'Tahap berikutnya'}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="sm:col-span-2 rounded-md border border-white/10 bg-[#080C14] p-3.5">
            <StageVisual stageId={active.id} language={language} />
          </div>
        </div>
      </div>

      {/* Kinetic Spec Marquee */}
      <div className="relative overflow-hidden border-y border-white/10 py-2.5 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <div className="flex w-max animate-marquee gap-8 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-3 whitespace-nowrap">
              <span className="h-1 w-1 rounded-full bg-blue-500" />
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
