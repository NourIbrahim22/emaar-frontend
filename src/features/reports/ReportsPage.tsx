import { useEffect, useState, type FormEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Building2,
  Calculator,
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  Eye,
  FileText,
  ListOrdered,
  MapPin,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface ReportsPageProps {
  userRole: UserRole;
}

type ReportType = 'damage' | 'cost' | 'priority' | 'transparency' | 'before_after';

interface Report {
  id: string;
  title: string;
  type: ReportType;
  region: string;
  date: string;
  format: 'PDF' | 'Excel' | 'GeoJSON';
}

const initialReports: Report[] = [
  { id: 'RPT-001', title: 'تقرير الأضرار الشامل - حلب', type: 'damage', region: 'حلب', date: '2026-02-10', format: 'PDF' },
  { id: 'RPT-002', title: 'تقرير التكاليف - مشروع طريق القدم', type: 'cost', region: 'دمشق', date: '2026-02-08', format: 'Excel' },
  { id: 'RPT-003', title: 'تقرير الأولويات - الربع الأول 2026', type: 'priority', region: 'حمص', date: '2026-02-05', format: 'PDF' },
  { id: 'RPT-004', title: 'تقرير الشفافية - يناير 2026', type: 'transparency', region: 'الكل', date: '2026-02-01', format: 'PDF' },
  { id: 'RPT-005', title: 'تقرير قبل/بعد - حي الجلوم', type: 'before_after', region: 'حلب', date: '2026-01-28', format: 'GeoJSON' },
];

const reportTypeLabels: Record<ReportType, string> = {
  damage: 'الأضرار',
  cost: 'التكاليف',
  priority: 'الأولويات',
  transparency: 'الشفافية',
  before_after: 'قبل / بعد',
};

const reportTypeIcons = {
  damage: Building2,
  cost: Calculator,
  priority: ListOrdered,
  transparency: Eye,
  before_after: RefreshCw,
} satisfies Record<ReportType, typeof Building2>;

const reportFilters: Array<{ key: 'all' | ReportType; label: string }> = [
  { key: 'all', label: 'الكل' },
  { key: 'damage', label: 'الأضرار' },
  { key: 'cost', label: 'التكاليف' },
  { key: 'priority', label: 'الأولويات' },
  { key: 'transparency', label: 'الشفافية' },
  { key: 'before_after', label: 'قبل / بعد' },
];

const formatLabels = { PDF: 'مستند PDF', Excel: 'جدول Excel', GeoJSON: 'بيانات GeoJSON' };

function ReportDownloadButton({ report, prominent = false }: { report: Report; prominent?: boolean }) {
  const reduceMotion = useReducedMotion() ?? false;
  const [isDownloading, setIsDownloading] = useState(false);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);
  const [error, setError] = useState('');

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const id = Date.now();
    setRipple({ x: event.clientX - bounds.left, y: event.clientY - bounds.top, id });
    window.setTimeout(() => setRipple((current) => current?.id === id ? null : current), 700);
  };

  const handleDownload = () => {
    setIsDownloading(true);
    setError('');
    try {
      const reportRows = [
        ['رقم التقرير', 'العنوان', 'النوع', 'المنطقة', 'التاريخ', 'صيغة الملف'],
        [report.id, report.title, reportTypeLabels[report.type], report.region, report.date, report.format],
      ];
      const csv = `\uFEFF${reportRows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\r\n')}`;
      const fileUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = fileUrl;
      anchor.download = `${report.id.toLowerCase()}-report.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1_000);
      window.setTimeout(() => setIsDownloading(false), 650);
    } catch (downloadError) {
      console.error(`Failed to export report ${report.id}.`, downloadError);
      setError('تعذر تجهيز الملف');
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-w-0 flex-1">
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onClick={handleDownload}
        disabled={isDownloading}
        className={`relative flex min-h-10 w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-3 py-2 text-sm font-bold transition disabled:cursor-wait disabled:opacity-80 ${
          prominent
            ? 'bg-gradient-to-l from-amber-400 to-orange-500 text-[#5C4033] shadow-md shadow-amber-500/15 hover:brightness-105'
            : 'bg-[#5C4033] text-white hover:bg-[#3E2A20]'
        }`}
      >
        <AnimatePresence>
          {ripple && (
            <motion.span
              key={ripple.id}
              initial={{ scale: 0, opacity: 0.55 }}
              animate={{ scale: 14, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}
              className="pointer-events-none absolute h-5 w-5 rounded-full bg-white"
              style={{ left: ripple.x - 10, top: ripple.y - 10 }}
            />
          )}
        </AnimatePresence>
        {isDownloading ? (
          <>
            <motion.span
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 0.8, ease: 'linear', repeat: Infinity }}
              className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-current/30 border-t-current"
            />
            جارٍ التجهيز
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            تنزيل CSV
          </>
        )}
      </button>
      {error && <p role="alert" className="mt-1 text-center text-[10px] font-semibold text-rose-600">{error}</p>}
    </div>
  );
}

function ReportDrawer({ report, onClose }: { report: Report; onClose: () => void }) {
  const reduceMotion = useReducedMotion() ?? false;
  const Icon = reportTypeIcons[report.type];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <motion.aside
        initial={{ x: reduceMotion ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduceMotion ? 0 : '100%' }}
        transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 280 }}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-preview-title"
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#5C4033] to-[#3E2A20] px-6 pb-7 pt-6 text-white sm:px-8">
          <div className="absolute -left-12 -top-20 h-56 w-56 rounded-full bg-amber-400/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-300"><Icon className="h-5 w-5" /></span>
              <div>
                <p className="mb-1 text-xs font-bold tracking-widest text-amber-300">{report.id}</p>
                <h2 id="report-preview-title" className="text-xl font-black leading-8">{report.title}</h2>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">{reportTypeLabels[report.type]}</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق معاينة التقرير" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 p-6 sm:p-8">
          <section>
            <h3 className="mb-3 text-sm font-extrabold text-slate-800">بيانات التقرير</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="mb-2 flex items-center gap-2 text-xs text-slate-500"><MapPin className="h-4 w-4 text-amber-500" />النطاق الجغرافي</p>
                <p className="font-bold text-slate-800">{report.region}</p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="mb-2 flex items-center gap-2 text-xs text-slate-500"><CalendarDays className="h-4 w-4 text-amber-500" />تاريخ الإصدار</p>
                <p className="font-bold text-slate-800">{report.date}</p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="mb-2 flex items-center gap-2 text-xs text-slate-500"><FileText className="h-4 w-4 text-amber-500" />نوع التقرير</p>
                <p className="font-bold text-slate-800">{reportTypeLabels[report.type]}</p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="mb-2 flex items-center gap-2 text-xs text-slate-500"><Download className="h-4 w-4 text-amber-500" />صيغة التصدير</p>
                <p className="font-bold text-slate-800">{formatLabels[report.format]}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-amber-100 bg-amber-50/60 p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-slate-800">
              <Eye className="h-4 w-4 text-amber-600" />
              ملخص التقرير
            </h3>
            <p className="text-sm leading-7 text-slate-600">
              يستعرض هذا التقرير {reportTypeLabels[report.type]} في {report.region}، ويضم ملخصاً منظماً للبيانات والنتائج المسجلة بتاريخ {report.date}.
              يمكن تنزيل بيانات التقرير التعريفية بصيغة CSV للاحتفاظ بها أو مشاركتها.
            </p>
          </section>

          <p className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs leading-6 text-slate-500">
            في هذا العرض، يصدر زر التنزيل بيانات التقرير التعريفية بصيغة CSV. سيتم توفير ملف {report.format} عند ربط التقارير بمصدر البيانات الفعلي.
          </p>

          <div className="flex items-center gap-3">
            <ReportDownloadButton report={report} prominent />
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50">
              إغلاق المعاينة
            </button>
          </div>
        </div>
      </motion.aside>
    </motion.div>
  );
}

function CreateReportDrawer({ onClose, onCreate }: {
  onClose: () => void;
  onCreate: (report: Omit<Report, 'id' | 'date'>) => void;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const [type, setType] = useState<ReportType>('damage');
  const [region, setRegion] = useState('');
  const [format, setFormat] = useState<Report['format']>('PDF');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanRegion = region.trim();
    if (!cleanRegion) return;
    onCreate({
      type,
      region: cleanRegion,
      format,
      title: `تقرير ${reportTypeLabels[type]} - ${cleanRegion}`,
    });
  };

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <motion.aside
        initial={{ x: reduceMotion ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduceMotion ? 0 : '100%' }}
        transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 280 }}
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-report-title"
      >
        <div className="bg-gradient-to-br from-[#5C4033] to-[#3E2A20] px-6 py-7 text-white sm:px-8">
          <div className="flex items-start justify-between">
            <div>
              <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-amber-300"><Plus className="h-5 w-5" /></span>
              <h2 id="create-report-title" className="text-2xl font-black">إنشاء تقرير جديد</h2>
              <p className="mt-2 text-sm text-slate-300">اختر نوع التقرير والنطاق لإضافته إلى مكتبتك.</p>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق إنشاء التقرير" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"><X className="h-5 w-5" /></button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col p-6 sm:p-8">
          <div className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">نوع التقرير</span>
              <span className="relative block">
                <select value={type} onChange={(event) => setType(event.target.value as ReportType)} className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pl-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-amber-400 focus:ring-4 focus:ring-amber-100">
                  {Object.entries(reportTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </span>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">المنطقة أو نطاق التقرير</span>
              <input
                required
                value={region}
                onChange={(event) => setRegion(event.target.value)}
                placeholder="مثال: حلب"
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:ring-4 focus:ring-amber-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">صيغة الملف</span>
              <span className="relative block">
                <select value={format} onChange={(event) => setFormat(event.target.value as Report['format'])} className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pl-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-amber-400 focus:ring-4 focus:ring-amber-100">
                  <option value="PDF">PDF</option>
                  <option value="Excel">Excel</option>
                  <option value="GeoJSON">GeoJSON</option>
                </select>
                <ChevronDown className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </span>
            </label>
          </div>

          <div className="mt-auto flex gap-3 border-t border-slate-100 pt-6">
            <button type="submit" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 px-4 py-3 text-sm font-extrabold text-[#5C4033] shadow-md shadow-amber-500/15 transition hover:brightness-105">
              <Check className="h-4 w-4" /> إنشاء التقرير
            </button>
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50">إلغاء</button>
          </div>
        </form>
      </motion.aside>
    </motion.div>
  );
}

export default function ReportsPage({ userRole }: ReportsPageProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [reports, setReports] = useState<Report[]>(initialReports);
  const [filterType, setFilterType] = useState<'all' | ReportType>('all');
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [isCreatingReport, setIsCreatingReport] = useState(false);

  const filteredReports = reports.filter((report) => filterType === 'all' || report.type === filterType);

  const handleCreateReport = (report: Omit<Report, 'id' | 'date'>) => {
    const now = new Date();
    const nextReport: Report = {
      ...report,
      id: `RPT-${String(reports.length + 1).padStart(3, '0')}`,
      date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    };
    setReports((current) => [nextReport, ...current]);
    setFilterType('all');
    setIsCreatingReport(false);
    setSelectedReport(nextReport);
  };

  return (
    <MainLayout userRole={userRole}>
      <motion.div
        dir="rtl"
        className="space-y-6 pb-8"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.4 }}
      >
        <motion.header
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#7B5B4A] p-6 text-white shadow-xl shadow-[#5C4033]/10 sm:p-8"
        >
          <div className="pointer-events-none absolute -left-10 -top-24 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold text-amber-300"><FileText className="h-4 w-4" /> مركز التقارير والتحليلات</p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">تقارير تصنع رؤية أوضح</h1>
              <p className="mt-2 max-w-xl text-sm leading-7 text-slate-300">استكشف التقارير حسب النوع والمنطقة، واطّلع على ملخصاتها أو جهّز تقريراً جديداً.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreatingReport(true)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 px-5 py-3 text-sm font-extrabold text-[#5C4033] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200"
            >
              <Plus className="h-5 w-5" />
              إنشاء تقرير جديد
            </button>
          </div>
          <div className="relative mt-6 flex items-center gap-2 text-xs text-slate-300">
            <FileText className="h-4 w-4 text-amber-300" />
            <span>{reports.length} تقارير متاحة</span>
            <span className="text-white/30">•</span>
            <span>اختر أي بطاقة لمعاينة تفاصيلها</span>
          </div>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.08 }}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
          role="group"
          aria-label="تصفية التقارير حسب النوع"
        >
          {reportFilters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setFilterType(filter.key)}
              aria-pressed={filterType === filter.key}
              className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                filterType === filter.key
                  ? 'bg-[#5C4033] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-amber-50 hover:text-amber-800'
              }`}
            >
              {filter.label}
            </button>
          ))}
          <span className="mr-auto px-3 text-xs font-semibold text-slate-400">{filteredReports.length} تقرير</span>
        </motion.section>

        {filteredReports.length ? (
          <motion.section
            layout
            className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3"
            aria-label="قائمة التقارير"
          >
            <AnimatePresence mode="popLayout">
              {filteredReports.map((report, index) => {
                const Icon = reportTypeIcons[report.type];
                return (
                  <motion.article
                    key={report.id}
                    layout
                    initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.97 }}
                    transition={{ duration: reduceMotion ? 0 : 0.3, delay: reduceMotion ? 0 : index * 0.045 }}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-300 hover:shadow-[0_18px_42px_-24px_rgba(27,42,74,0.42)]"
                  >
                    <div className="absolute inset-x-0 top-0 h-1 origin-right scale-x-0 bg-gradient-to-l from-amber-400 to-orange-500 transition-transform duration-300 group-hover:scale-x-100" />
                    <div className="flex items-start justify-between gap-4">
                      <button type="button" onClick={() => setSelectedReport(report)} className="flex min-w-0 items-start gap-3 text-right">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-colors group-hover:bg-amber-100">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="mb-1 block text-[10px] font-bold tracking-[0.14em] text-slate-400">{report.id}</span>
                          <span className="block text-base font-extrabold leading-6 text-slate-800 transition-colors group-hover:text-[#5C4033]">{report.title}</span>
                        </span>
                      </button>
                      <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600">{report.format}</span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-[10px] text-slate-400">نوع التقرير</p>
                        <p className="mt-1 text-xs font-bold text-slate-700">{reportTypeLabels[report.type]}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">النطاق الجغرافي</p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-bold text-slate-700"><MapPin className="h-3 w-3 text-slate-400" />{report.region}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-[10px] text-slate-400">تاريخ الإصدار</p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-bold text-slate-700"><CalendarDays className="h-3 w-3 text-slate-400" />{report.date}</p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
                      <ReportDownloadButton report={report} />
                      <button
                        type="button"
                        onClick={() => setSelectedReport(report)}
                        className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-600 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-800"
                      >
                        <Eye className="h-4 w-4" />
                        معاينة
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.section>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
            <FileText className="mx-auto mb-3 h-11 w-11 text-slate-300" />
            <p className="text-base font-bold text-slate-600">لا توجد تقارير في هذه الفئة</p>
            <p className="mt-1 text-sm text-slate-400">جرّب اختيار نوع آخر من عوامل التصفية.</p>
          </motion.div>
        )}
      </motion.div>

      <AnimatePresence>
        {selectedReport && <ReportDrawer report={selectedReport} onClose={() => setSelectedReport(null)} />}
        {isCreatingReport && <CreateReportDrawer onClose={() => setIsCreatingReport(false)} onCreate={handleCreateReport} />}
      </AnimatePresence>
    </MainLayout>
  );
}
