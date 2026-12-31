export const CAST_ORDER = ['budi', 'rina', 'siti', 'dimas'];

export const CHARACTERS = {
  budi: {
    name: 'Budi',
    role: { id: 'Sales Lead', en: 'Sales Lead' },
    color: '#3B82F6',
    voices: {
      id: 'id-ID-ArdiNeural',
      en: 'en-US-AndrewNeural',
    },
    basePitchHz: 0,
    baseRatePct: 2,
    basePitch: 0.96,
    baseRate: 1.02,
    gender: 'male',
  },
  rina: {
    name: 'Rina',
    role: { id: 'Kepala Gudang', en: 'Warehouse Lead' },
    color: '#0EA5E9',
    voices: {
      id: 'id-ID-GadisNeural',
      en: 'en-US-AvaNeural',
    },
    basePitchHz: 2,
    baseRatePct: 3,
    basePitch: 1.12,
    baseRate: 1.04,
    gender: 'female',
  },
  siti: {
    name: 'Siti',
    role: { id: 'Keuangan', en: 'Finance Manager' },
    color: '#10B981',
    voices: {
      id: 'id-ID-GadisNeural',
      en: 'en-US-EmmaNeural',
    },
    basePitchHz: -4,
    baseRatePct: -3,
    basePitch: 1.06,
    baseRate: 0.98,
    gender: 'female',
  },
  dimas: {
    name: 'Dimas',
    role: { id: 'Direktur', en: 'Director' },
    color: '#F59E0B',
    voices: {
      id: 'id-ID-ArdiNeural',
      en: 'en-US-BrianNeural',
    },
    basePitchHz: -7,
    baseRatePct: -5,
    basePitch: 0.88,
    baseRate: 0.96,
    gender: 'male',
  },
};

export const EMOTION_LABELS = {
  urgent: { id: 'Tegang', en: 'Urgent', color: '#F43F5E', pitchHz: 11, ratePct: 10 },
  excited: { id: 'Antusias', en: 'Excited', color: '#3B82F6', pitchHz: 8, ratePct: 7 },
  confident: { id: 'Mantap', en: 'Confident', color: '#0EA5E9', pitchHz: 1, ratePct: 0 },
  clever: { id: 'Sigap', en: 'Sharp', color: '#F59E0B', pitchHz: 6, ratePct: 5 },
  relieved: { id: 'Lega', en: 'Relieved', color: '#10B981', pitchHz: -2, ratePct: -3 },
  proud: { id: 'Bangga', en: 'Proud', color: '#F59E0B', pitchHz: -3, ratePct: -4 },
  calm: { id: 'Tenang', en: 'Calm', color: '#94A3B8', pitchHz: -3, ratePct: -4 },
};

// Single source of truth for UI script, interactive step-by-step walkthrough, AND neural MP3 voice-over clips.
export const STORY_SCENES = [
  {
    id: 'master',
    index: '01',
    time: '16:45',
    route: '/master/products',
    speaker: 'budi',
    emotion: 'confident',
    accent: '#3B82F6',
    label: { id: 'Data Master', en: 'Master Data' },
    stamp: { id: 'LANGKAH 01 · SIAP', en: 'STEP 01 · READY' },
    title: {
      id: 'Siapkan Data Master Dulu',
      en: 'Set Up Master Data First',
    },
    steps: {
      id: [
        { code: '01', label: 'Buat Kategori & Satuan', hint: 'Tab Kategori / Satuan → + Tambah' },
        { code: '02', label: 'Input Produk & SKU', hint: 'Set harga beli, jual & min. stok' },
        { code: '03', label: 'Daftarkan Mitra & Gudang', hint: 'Pelanggan, Pemasok & Lokasi' },
      ],
      en: [
        { code: '01', label: 'Create Categories & Units', hint: 'Category / Unit tabs → + Add New' },
        { code: '02', label: 'Add Products & SKUs', hint: 'Set cost, sell price & min. stock' },
        { code: '03', label: 'Register Partners & Warehouses', hint: 'Customers, Suppliers & Sites' },
      ],
    },
    segments: {
      id: [
        { text: 'Pertama, buka menu Data Master.', spoken: 'Pertama, buka menu Data Master!', emotion: 'confident', pitchHz: 4, ratePct: 1, pauseAfter: 240 },
        { text: 'Tambahkan kategori, satuan, lalu isi SKU produk lengkap dengan harga dan batas minimum stok.', spoken: 'Tambahkan kategori, satuan, lalu isi S K U produk lengkap dengan harga dan batas minimum stok.', emotion: 'calm', pitchHz: 0, ratePct: -1, pauseAfter: 260 },
        { text: 'Sekali beres, semua modul langsung siap pakai!', spoken: 'Sekali beres... semua modul langsung siap pakai!', emotion: 'excited', pitchHz: 9, ratePct: 4, pauseAfter: 200 },
      ],
      en: [
        { text: 'First, open Master Data.', spoken: 'First, open Master Data!', emotion: 'confident', pitchHz: 4, ratePct: 1, pauseAfter: 230 },
        { text: 'Add categories, units, then register SKUs with prices and minimum stock alerts.', emotion: 'calm', pitchHz: 0, ratePct: -1, pauseAfter: 250 },
        { text: 'Set it once, and every module works in sync!', emotion: 'excited', pitchHz: 8, ratePct: 4, pauseAfter: 200 },
      ],
    },
  },
  {
    id: 'sales',
    index: '02',
    time: '16:46',
    route: '/sales/orders',
    speaker: 'budi',
    emotion: 'excited',
    accent: '#2563EB',
    label: { id: 'Penjualan', en: 'Sales (SO)' },
    stamp: { id: 'PPN 11% OTOMATIS', en: 'AUTO VAT 11%' },
    title: {
      id: 'Alur Order Penjualan ke Faktur',
      en: 'Sales Order to Invoice Flow',
    },
    steps: {
      id: [
        { code: '01', label: 'Buat Pesanan (SO)', hint: 'Pilih pelanggan & baris produk' },
        { code: '02', label: 'Konfirmasi & Kirim', hint: 'Server hitung subtotal + PPN 11%' },
        { code: '03', label: 'Terbitkan Faktur & Bayar', hint: 'Catat pelunasan di Faktur Penjualan' },
      ],
      en: [
        { code: '01', label: 'Create Sales Order (SO)', hint: 'Select customer & line items' },
        { code: '02', label: 'Confirm & Ship', hint: 'Server computes subtotal + 11% VAT' },
        { code: '03', label: 'Issue Invoice & Collect', hint: 'Record payments in Sales Invoices' },
      ],
    },
    segments: {
      id: [
        { text: 'Langkah kedua, masuk ke Pesanan Penjualan.', spoken: 'Langkah kedua, masuk ke Pesanan Penjualan!', emotion: 'confident', pitchHz: 3, ratePct: 2, pauseAfter: 230 },
        { text: 'Pilih pelanggan dan tambah item—server otomatis menghitung subtotal plus PPN 11%.', spoken: 'Pilih pelanggan dan tambah item. Server otomatis menghitung subtotal plus P P N sebelas persen!', emotion: 'excited', pitchHz: 8, ratePct: 5, pauseAfter: 250 },
        { text: 'Konfirmasi, kirim, lalu klik Buat Faktur untuk catat pembayaran.', emotion: 'proud', pitchHz: 6, ratePct: -2, pauseAfter: 200 },
      ],
      en: [
        { text: 'Step two, open Sales Orders.', spoken: 'Step two, open Sales Orders!', emotion: 'confident', pitchHz: 3, ratePct: 2, pauseAfter: 220 },
        { text: 'Pick a customer and add items—the server computes subtotal plus 11% VAT automatically.', spoken: 'Pick a customer and add items. The server computes subtotal plus eleven percent V A T automatically.', emotion: 'excited', pitchHz: 7, ratePct: 4, pauseAfter: 240 },
        { text: 'Confirm, ship, then click Create Invoice to log payment.', emotion: 'proud', pitchHz: 5, ratePct: -2, pauseAfter: 200 },
      ],
    },
  },
  {
    id: 'inventory',
    index: '03',
    time: '16:47',
    route: '/inventory',
    speaker: 'rina',
    emotion: 'clever',
    accent: '#0EA5E9',
    label: { id: 'Inventori', en: 'Inventory' },
    stamp: { id: 'ACID · ANTI MINUS', en: 'ACID · SAFE STOCK' },
    title: {
      id: 'Pantau, Sesuaikan & Transfer Stok',
      en: 'Monitor, Adjust & Transfer Stock',
    },
    steps: {
      id: [
        { code: '01', label: 'Cek Level Stok Gudang', hint: 'Filter "Hanya Stok Menipis"' },
        { code: '02', label: 'Transfer Antar Gudang', hint: 'Pilih gudang asal, tujuan & qty' },
        { code: '03', label: 'Audit Riwayat Mutasi', hint: 'Tercatat otomatis (+/-) IN/OUT' },
      ],
      en: [
        { code: '01', label: 'Monitor Stock Levels', hint: 'Toggle "Low Stock Only" filter' },
        { code: '02', label: 'Inter-Warehouse Transfer', hint: 'Select source, target & qty' },
        { code: '03', label: 'Audit Stock Movements', hint: 'Auto-logged (+/-) ledger entries' },
      ],
    },
    segments: {
      id: [
        { text: 'Nah, kalau stok gudang Jakarta menipis,', spoken: 'Nah, kalau stok gudang Jakarta menipis...', emotion: 'urgent', pitchHz: 9, ratePct: 6, pauseAfter: 240 },
        { text: 'buka Inventori lalu aktifkan filter stok menipis, terus klik Transfer Antar Gudang.', spoken: 'buka Inventori, aktifkan filter stok menipis, terus klik Transfer Antar Gudang.', emotion: 'clever', pitchHz: 4, ratePct: 1, pauseAfter: 240 },
        { text: 'Sistem mengunci transaksi atomik—dijamin anti stok minus!', spoken: 'Sistem mengunci transaksi atomik... dijamin anti stok minus!', emotion: 'confident', pitchHz: 7, ratePct: 0, pauseAfter: 200 },
      ],
      en: [
        { text: 'When a warehouse runs low,', emotion: 'urgent', pitchHz: 8, ratePct: 5, pauseAfter: 230 },
        { text: 'open Inventory, toggle Low Stock Only, and click Warehouse Transfer.', emotion: 'clever', pitchHz: 4, ratePct: 2, pauseAfter: 230 },
        { text: 'Atomic database locking prevents negative stock every time!', emotion: 'confident', pitchHz: 6, ratePct: 0, pauseAfter: 200 },
      ],
    },
  },
  {
    id: 'purchasing',
    index: '04',
    time: '16:48',
    route: '/purchasing/orders',
    speaker: 'rina',
    emotion: 'excited',
    accent: '#F59E0B',
    label: { id: 'Pembelian', en: 'Purchasing' },
    stamp: { id: 'GRN → STOK NAIK', en: 'GRN → STOCK UP' },
    title: {
      id: 'Restock Lewat PO & GRN',
      en: 'Restock via PO & GRN',
    },
    steps: {
      id: [
        { code: '01', label: 'Buat Pesanan Pembelian (PO)', hint: 'Pilih pemasok, gudang & item' },
        { code: '02', label: 'Setujui & Terima GRN', hint: 'Stok gudang langsung bertambah' },
        { code: '03', label: 'Bayar Tagihan Vendor', hint: 'Pantau sisa hutang (AP) di Tagihan' },
      ],
      en: [
        { code: '01', label: 'Create Purchase Order (PO)', hint: 'Pick supplier, warehouse & items' },
        { code: '02', label: 'Approve & Receive GRN', hint: 'Warehouse stock increments live' },
        { code: '03', label: 'Settle Vendor Bills', hint: 'Track AP balance & record payment' },
      ],
    },
    segments: {
      id: [
        { text: 'Perlu restock? Langsung buat Pesanan Pembelian ke pemasok.', spoken: 'Perlu restock? Langsung buat Pesanan Pembelian ke pemasok!', emotion: 'clever', pitchHz: 6, ratePct: 4, pauseAfter: 230 },
        { text: 'Setelah manajer menyetujui dan barang tiba, klik Terima Barang GRN.', spoken: 'Setelah manajer menyetujui dan barang tiba, klik Terima Barang G R N.', emotion: 'calm', pitchHz: 0, ratePct: 0, pauseAfter: 240 },
        { text: 'Stok gudang otomatis naik, lalu catat tagihan vendornya!', emotion: 'excited', pitchHz: 8, ratePct: 4, pauseAfter: 200 },
      ],
      en: [
        { text: 'Need to restock? Raise a Purchase Order to your supplier.', emotion: 'clever', pitchHz: 6, ratePct: 4, pauseAfter: 230 },
        { text: 'Once approved and delivered, simply click Receive Goods GRN.', spoken: 'Once approved and delivered, simply click Receive Goods G R N.', emotion: 'calm', pitchHz: 0, ratePct: 0, pauseAfter: 240 },
        { text: 'Inventory updates automatically, then settle the vendor bill!', emotion: 'excited', pitchHz: 7, ratePct: 4, pauseAfter: 200 },
      ],
    },
  },
  {
    id: 'finance',
    index: '05',
    time: '16:49',
    route: '/finance/journals',
    speaker: 'siti',
    emotion: 'relieved',
    accent: '#10B981',
    label: { id: 'Keuangan', en: 'Finance' },
    stamp: { id: 'DEBIT = KREDIT', en: 'BALANCED ✓' },
    title: {
      id: 'Pembukuan & Posting Jurnal',
      en: 'Journal Entry & Ledger Posting',
    },
    steps: {
      id: [
        { code: '01', label: 'Siapkan Bagan Akun (COA)', hint: 'Aset, Kewajiban, Ekuitas, Laba/Beban' },
        { code: '02', label: 'Input Jurnal Double-Entry', hint: 'Wajib seimbang Debit = Kredit' },
        { code: '03', label: 'Posting & Cek Buku Besar', hint: 'Saldo AR/AP & Neraca terupdate' },
      ],
      en: [
        { code: '01', label: 'Configure Chart of Accounts', hint: 'Assets, Liabilities, Equity, P&L' },
        { code: '02', label: 'Record Double-Entry Journal', hint: 'Enforces Debit = Credit balance' },
        { code: '03', label: 'Post & Review Ledger', hint: 'Updates AR/AP & Balance Sheet' },
      ],
    },
    segments: {
      id: [
        { text: 'Untuk pembukuan, cek Bagan Akun lalu buka Jurnal Umum.', emotion: 'calm', pitchHz: -3, ratePct: -3, pauseAfter: 230 },
        { text: 'Masukkan baris Debit dan Kredit—tombol simpan aktif saat angkanya seimbang.', emotion: 'confident', pitchHz: 1, ratePct: -2, pauseAfter: 250 },
        { text: 'Klik Posting, dan Buku Besar langsung rapi tanpa lembur!', emotion: 'relieved', pitchHz: 6, ratePct: 2, pauseAfter: 200 },
      ],
      en: [
        { text: 'For accounting, verify your Chart of Accounts and open Journal Entries.', emotion: 'calm', pitchHz: -3, ratePct: -3, pauseAfter: 230 },
        { text: 'Add Debit and Credit lines—validation ensures they balance exactly.', emotion: 'confident', pitchHz: 1, ratePct: -2, pauseAfter: 250 },
        { text: 'Hit Post, and your General Ledger updates with zero late nights!', emotion: 'relieved', pitchHz: 6, ratePct: 2, pauseAfter: 200 },
      ],
    },
  },
  {
    id: 'hr',
    index: '06',
    time: '16:50',
    route: '/reports',
    speaker: 'dimas',
    emotion: 'proud',
    accent: '#A855F7',
    label: { id: 'SDM & Laporan', en: 'HR & Reports' },
    stamp: { id: 'SIAP EKSPOR CSV', en: 'EXPORT READY' },
    title: {
      id: 'Kelola SDM, Gaji & Laporan',
      en: 'HR, Payroll & Executive Reports',
    },
    steps: {
      id: [
        { code: '01', label: 'Absensi & Persetujuan Cuti', hint: 'Catat harian & approve cuti tim' },
        { code: '02', label: 'Proses Payroll Bulanan', hint: 'Gaji bersih dihitung di server' },
        { code: '03', label: 'Ekspor CSV & Cetak Laporan', hint: '6 laporan di Pusat Laporan' },
      ],
      en: [
        { code: '01', label: 'Attendance & Leave Approval', hint: 'Log check-ins & approve requests' },
        { code: '02', label: 'Run Monthly Payroll', hint: 'Net salary computed server-side' },
        { code: '03', label: 'Export CSV & Print Reports', hint: '6 reports in Reports Center' },
      ],
    },
    segments: {
      id: [
        { text: 'Terakhir, di modul SDM kamu bisa kelola absensi, setujui cuti, sampai proses payroll bulanan.', spoken: 'Terakhir, di modul S D M kamu bisa kelola absensi, setujui cuti, sampai proses payroll bulanan.', emotion: 'confident', pitchHz: -2, ratePct: -2, pauseAfter: 260 },
        { text: 'Lalu buka Pusat Laporan untuk cek laba rugi, neraca, dan valuasi stok.', emotion: 'calm', pitchHz: -3, ratePct: -3, pauseAfter: 240 },
        { text: 'Tinggal ekspor CSV atau cetak. Selamat bekerja dengan NEXORA ERP!', spoken: 'Tinggal ekspor C S V, atau cetak. Selamat bekerja dengan Nexora E R P!', emotion: 'proud', pitchHz: 4, ratePct: -2, pauseAfter: 220 },
      ],
      en: [
        { text: 'Finally, in HR you can log attendance, approve leaves, and run monthly payroll.', emotion: 'confident', pitchHz: -2, ratePct: -2, pauseAfter: 250 },
        { text: 'Then open Reports Center for Profit & Loss, Balance Sheet, and inventory valuation.', emotion: 'calm', pitchHz: -3, ratePct: -3, pauseAfter: 240 },
        { text: 'Export CSV or print in one click. Welcome to NEXORA ERP!', spoken: 'Export C S V or print in one click. Welcome to Nexora E R P!', emotion: 'proud', pitchHz: 4, ratePct: -1, pauseAfter: 220 },
      ],
    },
  },
];
