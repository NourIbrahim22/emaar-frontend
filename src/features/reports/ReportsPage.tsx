import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FileText,
  Download,
  Plus,
  Building2,
  Calculator,
  ListOrdered,
  Eye,
  RefreshCw,
  X,
  Send,
  Search,
  Command,
  AlertTriangle,
  CalendarDays,
  MapPin,
  Loader2,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  FileJson,
  FileBarChart,
  Trash2,
  Mail,
  Layers,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

/* ============================================================
   Types
   ============================================================ */
interface ReportsPageProps {
  userRole: UserRole;
}

type ReportType = 'damage' | 'cost' | 'priority' | 'transparency' | 'before_after';
type ReportFormat = 'PDF' | 'Excel' | 'GeoJSON' | 'CSV';
type SortKey = 'recent' | 'oldest' | 'title';
type ViewMode = 'cards' | 'table';

interface Report {
  id: string;
  title: string;
  type: ReportType;
  region: string;
  date: string;
  format: ReportFormat;
  size: string;
  status: 'ready' | 'generating' | 'failed';
}

/* ============================================================
   Data
   ============================================================ */
const INITIAL_REPORTS: Report[] = [
  {
    id: 'RPT-001',
    title: 'تقرير الأضرار الشامل - حلب',
    type: 'damage',
    region: 'حلب',
    date: '2026-02-10',
    format: 'PDF',
    size: '2.4 م.ب',
    status: 'ready',
  },
  {
    id: 'RPT-002',
    title: 'تقرير التكاليف - مشروع طريق القدم',
    type: 'cost',
    region: 'دمشق',
    date: '2026-02-08',
    format: 'Excel',
    size: '1.2 م.ب',
    status: 'ready',
  },
  {
    id: 'RPT-003',
    title: 'تقرير الأولويات - الربع الأول 2026',
    type: 'priority',
    region: 'حمص',
    date: '2026-02-05',
    format: 'PDF',
    size: '3.1 م.ب',
    status: 'ready',
  },
  {
    id: 'RPT-004',
    title: 'تقرير الشفافية - يناير 2026',
    type: 'transparency',
    region: 'الكل',
    date: '2026-02-01',
    format: 'PDF',
    size: '1.8 م.ب',
    status: 'ready',
  },
  {
    id: 'RPT-005',
    title: 'تقرير قبل/بعد - حي الجلوم',
    type: 'before_after',
    region: 'حلب',
    date: '2026-01-28',
    format: 'GeoJSON',
    size: '5.6 م.ب',
    status: 'ready',
  },
  {
    id: 'RPT-006',
    title: 'تقرير الأضرار - ريف دمشق',
    type: 'damage',
    region: 'ريف دمشق',
    date: '2026-02-11',
    format: 'CSV',
    size: '890 ك.ب',
    status: 'generating',
  },
];

const TYPE_LABELS: Record<ReportType, string> = {
  damage: 'الأضرار',
  cost: 'التكاليف',
  priority: 'الأولويات',
  transparency: 'الشفافية',
  before_after: 'قبل/بعد',
};

const TYPE_ICONS: Record<ReportType, typeof Building2> = {
  damage: Building2,
  cost: Calculator,
  priority: ListOrdered,
  transparency: Eye,
  before_after: RefreshCw,
};

const TYPE_COLORS: Record<ReportType, { bg: string; text: string }> = {
  damage: { bg: 'bg-red-100', text: 'text-red-700' },
  cost: { bg: 'bg-[#B87333]/15', text: 'text-[#8B4513]' },
  priority: { bg: 'bg-[#6B3A1F]/15', text: 'text-[#6B3A1F]' },
  transparency: { bg: 'bg-[#4A6372]/15', text: 'text-[#4A6372]' },
  before_after: { bg: 'bg-[#6B7A4A]/15', text: 'text-[#6B7A4A]' },
};

const FORMAT_ICONS: Record<ReportFormat, typeof FileText> = {
  PDF: FileText,
  Excel: FileSpreadsheet,
  GeoJSON: FileJson,
  CSV: FileBarChart,
};

const FORMAT_COLORS: Record<ReportFormat, string> = {
  PDF: 'bg-red-50 text-red-700 border-red-200',
  Excel: 'bg-[#6B7A4A]/10 text-[#6B7A4A] border-[#6B7A4A]/30',
  GeoJSON: 'bg-[#4A6372]/10 text-[#4A6372] border-[#4A6372]/30',
  CSV: 'bg-[#B87333]/10 text-[#8B4513] border-[#B87333]/30',
};

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('ar-SY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(d));

/* ============================================================
   Download helper
   ============================================================ */
const downloadReport = (report: Report) => {
  const content = {
    report: report,
    generatedAt: new Date().toISOString(),
    summary: `تقرير ${TYPE_LABELS[report.type]} يغطي منطقة ${report.region}`,
  };
  const mimeType =
    report.format === 'PDF'
      ? 'application/pdf'
      : report.format === 'Excel'
      ? 'application/vnd.ms-excel'
      : report.format === 'GeoJSON'
      ? 'application/geo+json'
      : 'text/csv';

  const blob = new Blob([JSON.stringify(content, null, 2)], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${report.id}.${report.format.toLowerCase()}`;
  a.click();
  URL.revokeObjectURL(url);
};

/* ============================================================
   Main
   ============================================================ */
export default function ReportsPage({ userRole }: ReportsPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  const [reports, setReports] = useState<Report[]>(INITIAL_REPORTS);
  const [filterType, setFilterType] = useState<ReportType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('recent');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showDonorModal, setShowDonorModal] = useState<Report | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [donorEmail, setDonorEmail] = useState('');
  const [donorSending, setDonorSending] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  /* Ctrl+K */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* Toast auto-dismiss */
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  /* Esc closes modals */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedReport(null);
        setShowDonorModal(null);
        setShowCreateModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* KPIs */
  const kpis = useMemo(() => {
    const ready = reports.filter((r) => r.status === 'ready').length;
    const generating = reports.filter((r) => r.status === 'generating').length;
    const byType = (t: ReportType) => reports.filter((r) => r.type === t).length;
    return { ready, generating, total: reports.length, byType };
  }, [reports]);

  /* Filter + sort */
  const filtered = useMemo(() => {
    let list = reports;

    if (filterType !== 'all') list = list.filter((r) => r.type === filterType);

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
      );
    }

    const sorted = [...list];
    switch (sortKey) {
      case 'oldest':
        sorted.sort((a, b) => +new Date(a.date) - +new Date(b.date));
        break;
      case 'title':
        sorted.sort((a, b) => a.title.localeCompare(b.title, 'ar'));
        break;
      case 'recent':
      default:
        sorted.sort((a, b) => +new Date(b.date) - +new Date(a.date));
    }
    return sorted;
  }, [reports, filterType, query, sortKey]);

  /* Handlers */
  const handleDownload = (report: Report) => {
    downloadReport(report);
    setToast(`تم تنزيل التقرير: ${report.id}`);
  };

  const handleCopyLink = async (report: Report) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/reports/${report.id}`);
      setToast('تم نسخ رابط التقرير');
    } catch {
      setToast('تعذّر النسخ');
    }
  };

  const handleSendToDonor = () => {
    if (!donorEmail.trim() || !donorEmail.includes('@')) {
      setToast('يرجى إدخال بريد إلكتروني صالح');
      return;
    }
    setDonorSending(true);
    setTimeout(() => {
      setDonorSending(false);
      setShowDonorModal(null);
      setDonorEmail('');
      setToast('تم إرسال التقرير للجهة المانحة بنجاح');
    }, 1200);
  };

  const handleDelete = (report: Report) => {
    setReports((prev) => prev.filter((r) => r.id !== report.id));
    setToast(`تم حذف التقرير ${report.id}`);
    setSelectedReport(null);
  };

  const resetFilters = () => {
    setFilterType('all');
    setQuery('');
  };

  const hasActiveFilters = filterType !== 'all' || query.trim() !== '';

  /* ============================================================
     Render
     ============================================================ */
  return (
    <MainLayout userRole={userRole}>
      <motion.div
        className="space-y-5 pb-8"
        variants={{
          hidden: { opacity: 0 },
          visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
        }}
        initial="hidden"
        animate="visible"
      >
        {/* HERO */}
        <motion.header
          variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] p-6 text-white shadow-xl sm:p-8"
        >
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-10 h-56 w-56 rounded-full bg-[#E8B67A]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-[#E8B67A]">
                <FileText className="h-3.5 w-3.5" />
                مركز التقارير
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">التقارير</h1>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                أنشئ، حمّل، وشارك التقارير مع الجهات المانحة.
              </p>
            </div>
            <motion.button
              whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.02 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#B87333] to-[#E8B67A] px-4 py-2.5 text-xs font-extrabold text-[#2D1B0E] shadow-lg shadow-[#B87333]/30 transition hover:shadow-xl"
            >
              <Plus className="h-4 w-4" />
              تقرير جديد
            </motion.button>
          </div>
        </motion.header>

        {/* KPIs */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KpiChip icon={FileText} label="إجمالي" value={String(kpis.total)} accent="#6B3A1F" />
          <KpiChip icon={CheckCircle2} label="جاهزة" value={String(kpis.ready)} accent="#6B7A4A" />
          <KpiChip
            icon={Loader2}
            label="قيد الإنشاء"
            value={String(kpis.generating)}
            accent="#B87333"
            pulse={kpis.generating > 0}
          />
          <KpiChip icon={Download} label="حمّلها اليوم" value="12" accent="#4A6372" />
        </motion.section>

        {/* TOOLBAR */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#96754F]" />
              <input
                ref={searchRef}
                aria-label="بحث في التقارير"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالعنوان، المنطقة، أو المعرّف..."
                className="h-10 w-full rounded-lg border border-[#E5D5BF] bg-[#FAF3E8] pr-10 pl-16 text-sm text-[#2D1B0E] placeholder-[#96754F] transition focus:border-[#B87333] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
              />
              {query ? (
                <button
                  onClick={() => setQuery('')}
                  className="absolute left-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-[#96754F] hover:bg-[#E5D5BF]/50"
                  aria-label="مسح"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="absolute left-2 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded border border-[#E5D5BF] bg-[#FAF3E8] px-1.5 py-0.5 text-[10px] font-mono text-[#96754F] sm:flex">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              )}
            </div>

            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-10 rounded-lg border border-[#E5D5BF] bg-white px-2.5 text-xs font-medium text-[#6B4A2E] outline-none transition hover:bg-[#FAF3E8] focus:border-[#B87333]"
              aria-label="ترتيب"
            >
              <option value="recent">الأحدث</option>
              <option value="oldest">الأقدم</option>
              <option value="title">حسب العنوان</option>
            </select>

            <div className="flex items-center gap-0.5 rounded-lg border border-[#E5D5BF] bg-white p-0.5">
              {[
                { id: 'cards' as const, icon: Layers, label: 'بطاقات' },
                { id: 'table' as const, icon: ListOrdered, label: 'جدول' },
              ].map((v) => {
                const Icon = v.icon;
                const active = viewMode === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setViewMode(v.id)}
                    className={`grid h-8 w-8 place-items-center rounded-md transition ${
                      active ? 'bg-[#6B3A1F] text-white' : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                    }`}
                    aria-label={v.label}
                    aria-pressed={active}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Type chips */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-[#96754F]">النوع:</span>
            {(['all', 'damage', 'cost', 'priority', 'transparency', 'before_after'] as const).map(
              (t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                    filterType === t
                      ? 'border-[#B87333] bg-[#B87333] text-white'
                      : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40'
                  }`}
                >
                  {t === 'all' ? 'الكل' : TYPE_LABELS[t]}
                </button>
              )
            )}
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="ml-auto flex items-center gap-0.5 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600 transition hover:bg-red-100"
              >
                <X className="h-2.5 w-2.5" />
                مسح
              </button>
            )}
          </div>
        </motion.section>

        {/* RESULTS */}
        <AnimatePresence mode="wait">
          {filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-[#E5D5BF] bg-white p-12 text-center shadow-sm"
            >
              <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#FAF3E8] text-[#96754F]">
                <FileText className="h-8 w-8" />
              </div>
              <h2 className="text-lg font-bold text-[#2D1B0E]">لا توجد تقارير</h2>
              <p className="mt-1 text-sm text-[#96754F]">
                {hasActiveFilters ? 'جرّب مسح الفلاتر' : 'ابدأ بإنشاء أول تقرير'}
              </p>
              {hasActiveFilters ? (
                <button
                  onClick={resetFilters}
                  className="mt-4 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  مسح الفلاتر
                </button>
              ) : (
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="mt-4 flex items-center gap-1.5 mx-auto rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  <Plus className="h-4 w-4" />
                  تقرير جديد
                </button>
              )}
            </motion.div>
          ) : viewMode === 'cards' ? (
            <motion.div
              key="cards"
              variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } }}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3"
            >
              {filtered.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  userRole={userRole}
                  onView={() => setSelectedReport(report)}
                  onDownload={() => handleDownload(report)}
                  onSendDonor={() => setShowDonorModal(report)}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div key="table" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <ReportsTable
                reports={filtered}
                onView={(r) => setSelectedReport(r)}
                onDownload={handleDownload}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* VIEW MODAL */}
      <AnimatePresence>
        {selectedReport && (
          <ReportViewModal
            report={selectedReport}
            userRole={userRole}
            onClose={() => setSelectedReport(null)}
            onDownload={() => handleDownload(selectedReport)}
            onCopy={() => handleCopyLink(selectedReport)}
            onDelete={() => handleDelete(selectedReport)}
            onSendDonor={() => {
              setSelectedReport(null);
              setShowDonorModal(selectedReport);
            }}
          />
        )}
      </AnimatePresence>

      {/* DONOR MODAL */}
      <AnimatePresence>
        {showDonorModal && (
          <DonorModal
            report={showDonorModal}
            email={donorEmail}
            setEmail={setDonorEmail}
            sending={donorSending}
            onClose={() => {
              setShowDonorModal(null);
              setDonorEmail('');
            }}
            onSend={handleSendToDonor}
          />
        )}
      </AnimatePresence>

      {/* CREATE MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <CreateReportModal
            onClose={() => setShowCreateModal(false)}
            onCreate={(newReport) => {
              setReports((prev) => [newReport, ...prev]);
              setShowCreateModal(false);
              setToast('تم إنشاء التقرير، جاري التجهيز...');
            }}
          />
        )}
      </AnimatePresence>

      {/* TOAST */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            className="fixed bottom-6 left-1/2 z-[110] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-[#6B7A4A]/30 bg-white px-4 py-3 text-xs font-bold text-[#6B7A4A] shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}

/* ============================================================
   KpiChip
   ============================================================ */
function KpiChip({
  icon: Icon,
  label,
  value,
  accent,
  pulse,
}: {
  icon: typeof FileText;
  label: string;
  value: string;
  accent: string;
  pulse?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#E5D5BF] bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-medium text-[#96754F]">{label}</p>
          <p className="mt-0.5 text-lg font-extrabold text-[#2D1B0E] tabular-nums">{value}</p>
        </div>
        <div
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
          style={{ backgroundColor: `${accent}15`, color: accent }}
        >
          <Icon className={`h-4 w-4 ${pulse ? 'animate-spin' : ''}`} />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ReportCard
   ============================================================ */
function ReportCard({
  report,
  userRole,
  onView,
  onDownload,
  onSendDonor,
}: {
  report: Report;
  userRole: UserRole;
  onView: () => void;
  onDownload: () => void;
  onSendDonor: () => void;
}) {
  const TypeIcon = TYPE_ICONS[report.type];
  const FormatIcon = FORMAT_ICONS[report.format];
  const typeColor = TYPE_COLORS[report.type];

  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
      className="h-full"
    >
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-[#B87333] hover:shadow-lg">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className={`grid h-10 w-10 place-items-center rounded-xl ${typeColor.bg} ${typeColor.text}`}>
            <TypeIcon className="h-5 w-5" />
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${FORMAT_COLORS[report.format]}`}
          >
            <FormatIcon className="h-2.5 w-2.5" />
            {report.format}
          </span>
        </div>

        <h3 className="mb-1 line-clamp-2 text-sm font-extrabold text-[#2D1B0E] transition group-hover:text-[#6B3A1F]">
          {report.title}
        </h3>
        <p className="mb-3 font-mono text-[10px] text-[#96754F]">{report.id}</p>

        <div className="mb-3 space-y-1.5 text-[11px] text-[#6B4A2E]">
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3 w-3 text-[#96754F]" />
            {report.region}
          </p>
          <p className="flex items-center gap-1.5">
            <CalendarDays className="h-3 w-3 text-[#96754F]" />
            {formatDate(report.date)}
          </p>
          <p className="flex items-center gap-1.5">
            <Download className="h-3 w-3 text-[#96754F]" />
            {report.size}
          </p>
        </div>

        {report.status === 'generating' && (
          <div className="mb-2 flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">
            <Loader2 className="h-3 w-3 animate-spin" />
            جاري التجهيز...
          </div>
        )}

        <div className="mt-auto space-y-1.5 border-t border-[#E5D5BF]/60 pt-3">
          <div className="flex gap-1.5">
            <button
              onClick={onDownload}
              disabled={report.status !== 'ready'}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:shadow-md disabled:opacity-50"
            >
              <Download className="h-3 w-3" />
              تحميل
            </button>
            <button
              onClick={onView}
              className="rounded-lg border border-[#E5D5BF] bg-white px-3 py-2 text-[10px] font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
            >
              عرض
            </button>
          </div>
          {userRole === 'gov_employee' && (
            <button
              onClick={onSendDonor}
              disabled={report.status !== 'ready'}
              className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#6B7A4A] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#4D5938] disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              إرسال للجهة المانحة
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* ============================================================
   ReportsTable
   ============================================================ */
function ReportsTable({
  reports,
  onView,
  onDownload,
}: {
  reports: Report[];
  onView: (r: Report) => void;
  onDownload: (r: Report) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead className="bg-[#FAF3E8]">
            <tr>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">التقرير</th>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">النوع</th>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">المنطقة</th>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">التاريخ</th>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">الصيغة</th>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">الحالة</th>
              <th className="px-3 py-3 text-center text-[10px] font-bold text-[#96754F]">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => {
              const typeColor = TYPE_COLORS[r.type];
              const TypeIcon = TYPE_ICONS[r.type];
              return (
                <tr key={r.id} className="border-t border-[#E5D5BF]/60 transition hover:bg-[#FAF3E8]/60">
                  <td className="px-3 py-2.5">
                    <p className="text-xs font-bold text-[#2D1B0E]">{r.title}</p>
                    <p className="font-mono text-[10px] text-[#96754F]">{r.id}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex items-center gap-1 rounded-full ${typeColor.bg} ${typeColor.text} px-2 py-0.5 text-[10px] font-bold`}>
                      <TypeIcon className="h-2.5 w-2.5" />
                      {TYPE_LABELS[r.type]}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-[#6B4A2E]">{r.region}</td>
                  <td className="px-3 py-2.5 text-[10px] text-[#96754F]">{formatDate(r.date)}</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${FORMAT_COLORS[r.format]}`}>
                      {r.format}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {r.status === 'ready' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#6B7A4A]/10 px-2 py-0.5 text-[10px] font-bold text-[#6B7A4A]">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        جاهز
                      </span>
                    ) : r.status === 'generating' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        جاري
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        فشل
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => onView(r)}
                        className="grid h-6 w-6 place-items-center rounded text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#B87333]"
                        aria-label="عرض"
                      >
                        <Eye className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => onDownload(r)}
                        disabled={r.status !== 'ready'}
                        className="grid h-6 w-6 place-items-center rounded text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#B87333] disabled:opacity-40"
                        aria-label="تحميل"
                      >
                        <Download className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================
   ReportViewModal
   ============================================================ */
function ReportViewModal({
  report,
  userRole,
  onClose,
  onDownload,
  onCopy,
  onDelete,
  onSendDonor,
}: {
  report: Report;
  userRole: UserRole;
  onClose: () => void;
  onDownload: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onSendDonor: () => void;
}) {
  const TypeIcon = TYPE_ICONS[report.type];
  const FormatIcon = FORMAT_ICONS[report.format];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
      >
        <div className={`flex items-start justify-between bg-gradient-to-l from-[#3D2317] to-[#6B3A1F] p-5 text-white`}>
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/10">
              <TypeIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] text-white/60">{report.id}</p>
              <h2 id="report-modal-title" className="text-base font-extrabold">
                {report.title}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-2.5">
            <InfoBlock label="النوع" value={TYPE_LABELS[report.type]} />
            <InfoBlock label="المنطقة" value={report.region} />
            <InfoBlock label="التاريخ" value={formatDate(report.date)} />
            <InfoBlock label="الصيغة" value={report.format} icon={FormatIcon} />
          </div>

          <div className="rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] p-3">
            <p className="mb-1 text-[10px] font-bold text-[#96754F]">ملخص التقرير</p>
            <p className="text-xs leading-6 text-[#6B4A2E]">
              تقرير {TYPE_LABELS[report.type]} يغطي منطقة {report.region}. يتضمن تحليلاً مفصلاً
              للبيانات والنتائج، مع الرسوم البيانية والجداول الداعمة. يمكن تحميل التقرير
              بصيغة {report.format} للحصول على التفاصيل الكاملة.
            </p>
          </div>

          <div className={`flex items-center gap-2 rounded-xl border p-3 ${FORMAT_COLORS[report.format]}`}>
            <FormatIcon className="h-4 w-4 shrink-0" />
            <p className="text-[11px] font-bold">ملف {report.format} · {report.size}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[#E5D5BF] bg-[#FAF3E8]/50 p-4">
          <button
            onClick={onDownload}
            disabled={report.status !== 'ready'}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            تحميل
          </button>
          <button
            onClick={onCopy}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
            aria-label="نسخ الرابط"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          {userRole === 'gov_employee' && (
            <button
              onClick={onSendDonor}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#6B7A4A] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#4D5938]"
            >
              <Send className="h-3.5 w-3.5" />
              إرسال
            </button>
          )}
          <button
            onClick={onDelete}
            className="grid h-9 w-9 place-items-center rounded-lg border border-red-200 bg-white text-red-600 transition hover:bg-red-50"
            aria-label="حذف"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function InfoBlock({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: typeof FileText;
}) {
  return (
    <div className="rounded-lg border border-[#E5D5BF] bg-[#FAF3E8] p-2.5">
      <p className="text-[10px] text-[#96754F]">{label}</p>
      <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[#2D1B0E]">
        {Icon && <Icon className="h-3 w-3 text-[#96754F]" />}
        {value}
      </p>
    </div>
  );
}

/* ============================================================
   DonorModal
   ============================================================ */
function DonorModal({
  report,
  email,
  setEmail,
  sending,
  onClose,
  onSend,
}: {
  report: Report;
  email: string;
  setEmail: (v: string) => void;
  sending: boolean;
  onClose: () => void;
  onSend: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-4 flex items-start justify-between">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#6B7A4A]/10 text-[#6B7A4A]">
            <Mail className="h-5 w-5" />
          </div>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-[#96754F] transition hover:bg-[#FAF3E8]"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2 className="text-base font-extrabold text-[#2D1B0E]">إرسال للجهة المانحة</h2>
        <p className="mt-1 text-xs text-[#96754F]">
          سيتم إرسال رابط آمن لتحميل التقرير.
        </p>

        <div className="mt-4 rounded-lg border border-[#E5D5BF] bg-[#FAF3E8] p-3">
          <p className="text-xs font-bold text-[#2D1B0E]">{report.title}</p>
          <p className="mt-0.5 font-mono text-[10px] text-[#96754F]">{report.id}</p>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
            البريد الإلكتروني للجهة
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="donor@example.com"
            dir="ltr"
            className="w-full rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs text-[#2D1B0E] placeholder-[#96754F] transition focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
          />
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
          >
            إلغاء
          </button>
          <button
            onClick={onSend}
            disabled={sending}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#6B7A4A] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#4D5938] disabled:opacity-60"
          >
            {sending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                جاري الإرسال...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                إرسال
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ============================================================
   CreateReportModal
   ============================================================ */
function CreateReportModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (report: Report) => void;
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ReportType>('damage');
  const [region, setRegion] = useState('حلب');
  const [format, setFormat] = useState<ReportFormat>('PDF');
  const [error, setError] = useState('');

  const handleCreate = () => {
    if (!title.trim()) {
      setError('عنوان التقرير مطلوب');
      return;
    }
    const newReport: Report = {
      id: `RPT-${String(Math.floor(Math.random() * 900) + 100)}`,
      title: title.trim(),
      type,
      region,
      format,
      date: new Date().toISOString().split('T')[0],
      size: '—',
      status: 'generating',
    };
    onCreate(newReport);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-4 flex items-start justify-between">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white">
            <Plus className="h-5 w-5" />
          </div>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-[#96754F] transition hover:bg-[#FAF3E8]"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2 className="text-base font-extrabold text-[#2D1B0E]">تقرير جديد</h2>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#2D1B0E]">
              العنوان <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="تقرير الأضرار - ..."
              className="w-full rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs transition focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
            />
            {error && <p className="mt-1 text-[10px] text-red-600">{error}</p>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#2D1B0E]">النوع</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ReportType)}
                className="w-full rounded-lg border border-[#E5D5BF] bg-white px-2 py-2.5 text-xs focus:border-[#B87333] focus:outline-none"
              >
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#2D1B0E]">الصيغة</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ReportFormat)}
                className="w-full rounded-lg border border-[#E5D5BF] bg-white px-2 py-2.5 text-xs focus:border-[#B87333] focus:outline-none"
              >
                {Object.keys(FORMAT_ICONS).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#2D1B0E]">المنطقة</label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full rounded-lg border border-[#E5D5BF] bg-white px-2 py-2.5 text-xs focus:border-[#B87333] focus:outline-none"
            >
              {['حلب', 'دمشق', 'حمص', 'إدلب', 'ريف دمشق', 'الكل'].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
          >
            إلغاء
          </button>
          <button
            onClick={handleCreate}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg"
          >
            <Plus className="h-3.5 w-3.5" />
            إنشاء
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}