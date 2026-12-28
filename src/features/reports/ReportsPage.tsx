import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { getRegionReports, type RegionReport } from '../../lib/api';
import { Summary } from './SendRegionReport';
import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FileText,
  Download,
  Building2,
  ListOrdered,
  Eye,
  RefreshCw,
  X,
  Search,
  Command,
  CalendarDays,
  MapPin,
  CheckCircle2,
  Copy,
  FileBarChart,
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

type ReportType = 'complete' | 'partial';
type ReportFormat = 'CSV';
type SortKey = 'recent' | 'oldest' | 'title';
type ViewMode = 'cards' | 'table';

interface Report extends RegionReport {
  title: string;
  type: ReportType;
  region: string;
  date: string;
  format: ReportFormat;
}

const TYPE_LABELS = { complete: 'تحليل مكتمل', partial: 'تحليل جزئي' };
const TYPE_ICONS = { complete: Building2, partial: Building2 };
const TYPE_COLORS = {
  complete: { bg: 'bg-[#6B7A4A]/15', text: 'text-[#6B7A4A]' },
  partial: { bg: 'bg-[#B87333]/15', text: 'text-[#8B4513]' },
};
const FORMAT_ICONS = { CSV: FileBarChart };
const FORMAT_COLORS = { CSV: 'bg-[#B87333]/10 text-[#8B4513] border-[#B87333]/30' };

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('ar-SY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(d));

/* ============================================================
   Download helper
   ============================================================ */
const levels = { intact: 'سليم', minor: 'ضرر طفيف', major: 'ضرر كبير', destroyed: 'مدمر' };

function VerificationSummary({ report }: { report: Report }) {
  const field = report.results.verification;
  if (!field) return null;
  return (
    <section className="space-y-2 break-words rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] p-4 text-sm text-[#6B4A2E]">
      <h3 className="font-extrabold">تقرير التحقق الميداني المعتمد</h3>
      <p>الأصل · {field.asset_id} · {field.area_sqm} م²</p>
      <p>نتيجة تحليل الضرر · {field.damage_level ? levels[field.damage_level] : 'بانتظار التحليل'}</p>
      {field.engineer_notes && <p>ملاحظات التقييم · {field.engineer_notes}</p>}
      <p>الفريق الميداني · {field.field_team || 'غير محدد'} · {field.completed_at && formatDate(field.completed_at)}</p>
      <p>درجة الضرر الميدانية · {field.observed_damage ? levels[field.observed_damage] : 'غير محددة'}</p>
      {field.security_warning && <p>سبب التحقق · {field.security_warning}</p>}
      <p className="whitespace-pre-wrap">ملاحظات الفريق · {field.field_notes || '—'}</p>
      {report.field_image_url && <a className="block" href={report.field_image_url} target="_blank" rel="noopener noreferrer">
        <img src={report.field_image_url} alt="صورة التحقق الميداني" className="max-h-64 w-full rounded-xl object-contain" />
      </a>}
    </section>
  );
}

const downloadReport = (report: Report) => {
  const data = report.results;
  const rows = [
    ['المنطقة', 'الرمز', 'المهندس', 'تاريخ الإرسال', 'إجمالي الأصول', 'محلل', 'غير محلل', 'سليم', 'طفيف', 'كبير', 'مدمر', 'المساحة المتضررة م²', 'ملاحظات'],
    [data.governorate_district, data.p_code, report.engineer, report.date, data.total, data.analyzed,
      data.total - data.analyzed, data.intact, data.minor, data.major, data.destroyed, data.damaged_area, report.notes],
  ];
  const field = data.verification;
  if (field) {
    rows[0].push('الأصل', 'المساحة', 'نتيجة التحليل', 'ملاحظات التقييم', 'الفريق', 'درجة الضرر الميدانية',
      'تاريخ التحقق', 'سبب التحقق', 'ملاحظات الفريق', 'رابط الصورة');
    rows[1].push(field.asset_id, field.area_sqm, field.damage_level ? levels[field.damage_level] : 'بانتظار التحليل',
      field.engineer_notes, field.field_team ?? '', field.observed_damage ? levels[field.observed_damage] : '',
      field.completed_at ?? '', field.security_warning, field.field_notes, report.field_image_url ?? '');
  }
  const csv = rows.map(row => row.map(value => {
    const text = String(value).replace(/"/g, '""');
    return '"' + (/^\s*[=+@-]/.test(text) ? "'" : '') + text + '"';
  }).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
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

  const { user } = useAuth();
  const inbox = useQuery({ queryKey: ['region-reports', user?.id], queryFn: getRegionReports, gcTime: 0, refetchInterval: 15000 });
  const reports = useMemo<Report[]>(() => (inbox.data ?? []).map(row => ({
    ...row, date: row.created_at, format: 'CSV',
    title: (row.results.verification ? 'تحليل الأضرار والتحقق الميداني · ' : 'نتائج تحليل أضرار ') + row.results.governorate_district,
    region: row.results.governorate_district + ' · ' + row.results.p_code,
    type: row.results.total === row.results.analyzed ? 'complete' : 'partial',
  })), [inbox.data]);
  const [filterType, setFilterType] = useState<ReportType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('recent');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id');
    if (id && inbox.data) {
      setSelectedReport(reports.find(r => r.id === id) ?? null);
      history.replaceState(history.state, '', location.pathname);
    }
  }, [inbox.data, reports]);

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
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* KPIs */
  const kpis = useMemo(() => {
    const complete = reports.filter(r => r.type === 'complete').length;
    return { complete, partial: reports.length - complete, total: reports.length,
      regions: new Set(reports.map(r => r.results.id)).size };
  }, [reports]);

  /* Filter + sort */
  const filtered = useMemo(() => {
    let list = reports;

    if (filterType !== 'all') list = list.filter((r) => r.type === filterType);

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) || r.engineer.toLowerCase().includes(q) ||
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
      await navigator.clipboard.writeText(`${window.location.origin}/reports?id=${report.id}`);
      setToast('تم نسخ رابط التقرير');
    } catch {
      setToast('تعذّر النسخ');
    }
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
          className="page-banner"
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
                تقارير نتائج تحليل الأضرار التي أرسلها المهندسون إليك.
              </p>
            </div>
            <motion.button
              whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.02 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              onClick={() => void inbox.refetch()} disabled={inbox.isFetching}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#B87333] to-[#E8B67A] px-4 py-2.5 text-xs font-extrabold text-[#2D1B0E] shadow-lg shadow-[#B87333]/30 transition hover:shadow-xl"
            >
              <RefreshCw className={inbox.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
              تحديث التقارير
            </motion.button>
          </div>
        </motion.header>

        {/* KPIs */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KpiChip icon={FileText} label="إجمالي" value={String(kpis.total)} accent="#6B3A1F" />
          <KpiChip icon={CheckCircle2} label="تحليل مكتمل" value={String(kpis.complete)} accent="#6B7A4A" />
          <KpiChip icon={Building2} label="تحليل جزئي" value={String(kpis.partial)} accent="#B87333" />
          <KpiChip icon={MapPin} label="المناطق" value={String(kpis.regions)} accent="#4A6372" />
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
                placeholder="ابحث بالعنوان، المنطقة، المهندس أو المعرّف..."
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
            {(['all', 'complete', 'partial'] as const).map(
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
          {inbox.isError || inbox.isPending ? (
            <p role={inbox.isError ? 'alert' : 'status'} className="rounded-2xl border border-line bg-white p-8 text-center text-muted">
              {inbox.isError ? 'تعذّر تحميل التقارير. اضغط تحديث التقارير للمحاولة مجدداً.' : 'جارٍ تحميل التقارير…'}
            </p>
          ) : filtered.length === 0 ? (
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
                {hasActiveFilters ? 'جرّب مسح الفلاتر' : 'ستظهر هنا التقارير التي يرسلها إليك المهندس.'}
              </p>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="mt-4 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  مسح الفلاتر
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
                  onView={() => setSelectedReport(report)}
                  onDownload={() => handleDownload(report)}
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
            onClose={() => setSelectedReport(null)}
            onDownload={() => handleDownload(selectedReport)}
            onCopy={() => handleCopyLink(selectedReport)}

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
  onView,
  onDownload,
}: {
  report: Report;
  onView: () => void;
  onDownload: () => void;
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
        <p className="mb-3 text-xs text-muted">المهندس {report.engineer} · {TYPE_LABELS[report.type]}</p>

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
            {report.results.analyzed} من {report.results.total} أصل محلل
          </p>
        </div>


        <div className="mt-auto space-y-1.5 border-t border-[#E5D5BF]/60 pt-3">
          <div className="flex gap-1.5">
            <button
              onClick={onDownload}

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
                    <p className="text-xs text-muted">المهندس {r.engineer}</p>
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

                      <span className="inline-flex items-center gap-1 rounded-full bg-[#6B7A4A]/10 px-2 py-0.5 text-[10px] font-bold text-[#6B7A4A]">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        جاهز
                      </span>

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
  onClose,
  onDownload,
  onCopy,

}: {
  report: Report;
  onClose: () => void;
  onDownload: () => void;
  onCopy: () => void;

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
            <InfoBlock label="المهندس المرسل" value={report.engineer} />
            <InfoBlock label="المنطقة" value={report.region} />
            <InfoBlock label="التاريخ" value={formatDate(report.date)} />
            <InfoBlock label="الصيغة" value={report.format} icon={FormatIcon} />
          </div>

          <Summary data={report.results} />
          <VerificationSummary report={report} />
          {report.notes && <p className="whitespace-pre-wrap break-words text-sm text-muted">ملاحظات المهندس: {report.notes}</p>}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[#E5D5BF] bg-[#FAF3E8]/50 p-4">
          <button
            onClick={onDownload}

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
