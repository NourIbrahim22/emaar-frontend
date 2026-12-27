import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Eye,
  TrendingUp,
  DollarSign,
  Users,
  CheckCircle,
  Download,
  Calculator,
  X,
  FileText,
  Check,
  Ban,
  Clock,
  Search,
  Filter,
  Command,
  AlertTriangle,
  MapPin,
  Award,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

/* ============================================================
   Types
   ============================================================ */
interface TransparencyPageProps {
  userRole: UserRole;
}

interface FundedProject {
  id: string;
  name: string;
  location: string;
  budget: number;
  spent: number;
  beneficiaries: number;
  roi: number;
  roiGrade: 'A' | 'B' | 'C';
  progress: number;
  sector: string;
}

type ReportStatus = 'pending' | 'approved' | 'rejected';

interface IncomingReport {
  id: string;
  title: string;
  region: string;
  cost: number;
  projectDetails: string;
  status: ReportStatus;
  rejectionReason?: string;
}

type SortKey = 'roi-desc' | 'roi-asc' | 'budget-desc' | 'progress' | 'beneficiaries';
type FilterGrade = 'all' | 'A' | 'B' | 'C';

/* ============================================================
   Data
   ============================================================ */
const INITIAL_PROJECTS: FundedProject[] = [
  {
    id: 'PRJ-001',
    name: 'إعادة بناء 200 وحدة سكنية',
    location: 'حمص - الوعر',
    budget: 12500000,
    spent: 7750000,
    beneficiaries: 45000,
    roi: 3.6,
    roiGrade: 'A',
    progress: 62,
    sector: 'سكني',
  },
  {
    id: 'PRJ-002',
    name: 'تأهيل مستشفى دوما',
    location: 'ريف دمشق - دوما',
    budget: 4800000,
    spent: 2160000,
    beneficiaries: 28000,
    roi: 5.8,
    roiGrade: 'A',
    progress: 45,
    sector: 'صحي',
  },
  {
    id: 'PRJ-003',
    name: 'فتح طريق حلب - دمشق',
    location: 'حلب',
    budget: 2100000,
    spent: 2100000,
    beneficiaries: 120000,
    roi: 57.1,
    roiGrade: 'A',
    progress: 100,
    sector: 'بنية تحتية',
  },
  {
    id: 'PRJ-004',
    name: 'إعادة بناء مدرسة الجلوم',
    location: 'حلب - الجلوم',
    budget: 1200000,
    spent: 0,
    beneficiaries: 1500,
    roi: 1.25,
    roiGrade: 'C',
    progress: 15,
    sector: 'تعليمي',
  },
];

const INITIAL_REPORTS: IncomingReport[] = [
  {
    id: 'RPT-001',
    title: 'تقرير الأضرار الشامل - حلب',
    region: 'حلب',
    cost: 12500000,
    projectDetails: 'إعادة بناء 200 وحدة سكنية متضررة في حي الوعر.',
    status: 'pending',
  },
  {
    id: 'RPT-002',
    title: 'تقرير التكاليف - مشروع طريق القدم',
    region: 'دمشق',
    cost: 2100000,
    projectDetails: 'فتح طريق حلب - دمشق.',
    status: 'pending',
  },
];

const ROI_GRADE_STYLES: Record<string, { bg: string; text: string; ring: string }> = {
  A: { bg: 'bg-[#6B7A4A]/15', text: 'text-[#6B7A4A]', ring: 'ring-[#6B7A4A]/30' },
  B: { bg: 'bg-[#B87333]/15', text: 'text-[#8B4513]', ring: 'ring-[#B87333]/30' },
  C: { bg: 'bg-[#96754F]/15', text: 'text-[#96754F]', ring: 'ring-[#96754F]/30' },
};

const STATUS_STYLES: Record<ReportStatus, { label: string; bg: string; text: string; icon: typeof Clock }> = {
  pending: { label: 'قيد المراجعة', bg: 'bg-amber-50', text: 'text-amber-800', icon: Clock },
  approved: { label: 'تمت الموافقة', bg: 'bg-[#6B7A4A]/15', text: 'text-[#6B7A4A]', icon: Check },
  rejected: { label: 'مرفوض', bg: 'bg-red-100', text: 'text-red-700', icon: Ban },
};

/* ============================================================
   Helpers
   ============================================================ */
const formatMillions = (n: number) => `${(n / 1_000_000).toFixed(1)} م. $`;

const formatNumber = (n: number) => new Intl.NumberFormat('en-US').format(n);

/* ============================================================
   Main
   ============================================================ */
export default function TransparencyPage({ userRole }: TransparencyPageProps) {

  const [projects] = useState<FundedProject[]>(INITIAL_PROJECTS);
  const [reports, setReports] = useState<IncomingReport[]>(INITIAL_REPORTS);
  const [selectedProject, setSelectedProject] = useState<FundedProject | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [rejectingReport, setRejectingReport] = useState<IncomingReport | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  /* Filters */
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('roi-desc');
  const [filterGrade, setFilterGrade] = useState<FilterGrade>('all');
  const [showFilters, setShowFilters] = useState(false);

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
        setSelectedProject(null);
        setRejectingReport(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* KPIs */
  const kpis = useMemo(() => {
    const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
    const totalSpent = projects.reduce((s, p) => s + p.spent, 0);
    const totalBeneficiaries = projects.reduce((s, p) => s + p.beneficiaries, 0);
    const avgROI = projects.reduce((s, p) => s + p.roi, 0) / projects.length;
    const spentRate = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
    return { totalBudget, totalSpent, totalBeneficiaries, avgROI, spentRate };
  }, [projects]);

  /* Filtered projects */
  const filteredProjects = useMemo(() => {
    let list = projects;

    if (filterGrade !== 'all') list = list.filter((p) => p.roiGrade === filterGrade);

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
      );
    }

    const sorted = [...list];
    switch (sortKey) {
      case 'roi-desc':
        sorted.sort((a, b) => b.roi - a.roi);
        break;
      case 'roi-asc':
        sorted.sort((a, b) => a.roi - b.roi);
        break;
      case 'budget-desc':
        sorted.sort((a, b) => b.budget - a.budget);
        break;
      case 'progress':
        sorted.sort((a, b) => b.progress - a.progress);
        break;
      case 'beneficiaries':
        sorted.sort((a, b) => b.beneficiaries - a.beneficiaries);
        break;
    }
    return sorted;
  }, [projects, filterGrade, query, sortKey]);

  /* Handlers */
  const handleApprove = (id: string) => {
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'approved' } : r))
    );
    setToast('تمت الموافقة على التقرير');
  };

  const handleRejectClick = (report: IncomingReport) => {
    setRejectingReport(report);
    setRejectReason('');
    setRejectError('');
  };

  const handleRejectConfirm = () => {
    if (!rejectingReport) return;
    if (!rejectReason.trim()) {
      setRejectError('سبب الرفض مطلوب');
      return;
    }
    setReports((prev) =>
      prev.map((r) =>
        r.id === rejectingReport.id
          ? { ...r, status: 'rejected', rejectionReason: rejectReason.trim() }
          : r
      )
    );
    setToast('تم رفض التقرير');
    setRejectingReport(null);
    setRejectReason('');
  };

  const handleExport = (format: 'CSV' | 'JSON') => {
    if (format === 'CSV') {
      const headers = ['id', 'name', 'location', 'budget', 'spent', 'beneficiaries', 'roi', 'roiGrade', 'progress'];
      const rows = projects.map((p) =>
        headers.map((h) => JSON.stringify((p as any)[h])).join(',')
      );
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transparency-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const blob = new Blob([JSON.stringify(projects, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transparency-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setToast(`تم تصدير التقرير (${format})`);
  };

  const resetFilters = () => {
    setQuery('');
    setFilterGrade('all');
  };

  const hasActiveFilters = query.trim() !== '' || filterGrade !== 'all';
  const pendingCount = reports.filter((r) => r.status === 'pending').length;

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
                <Eye className="h-3.5 w-3.5" />
                الشفافية المفتوحة
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                لوحة الشفافية
              </h1>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                عرض شفاف للمشاريع الممولة، مع مؤشر العائد على الإعمار (ROI).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleExport('CSV')}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white/80 transition hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                تصدير
              </button>
            </div>
          </div>
        </motion.header>

        {/* KPIs */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KpiChip
            icon={DollarSign}
            label="إجمالي المخصص"
            value={formatMillions(kpis.totalBudget)}
            accent="#6B3A1F"
          />
          <KpiChip
            icon={TrendingUp}
            label="إجمالي المصروف"
            value={formatMillions(kpis.totalSpent)}
            accent="#B87333"
            sub={`${kpis.spentRate.toFixed(0)}% من المخصص`}
          />
          <KpiChip
            icon={Users}
            label="المستفيدون"
            value={formatNumber(kpis.totalBeneficiaries)}
            accent="#4A6372"
          />
          <KpiChip
            icon={Award}
            label="متوسط ROI"
            value={kpis.avgROI.toFixed(1)}
            accent="#6B7A4A"
            trend={kpis.avgROI > 10 ? 'up' : undefined}
          />
        </motion.section>

        {/* REPORTS FROM GOV */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#B87333]/15 text-[#8B4513]">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#96754F]">تقارير واردة</p>
                <h2 className="text-sm font-extrabold text-[#2D1B0E]">من الحكومة</h2>
              </div>
            </div>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
              {pendingCount} قيد المراجعة
            </span>
          </div>

          <div className="space-y-2">
            {reports.length === 0 ? (
              <div className="py-8 text-center">
                <FileText className="mx-auto mb-2 h-8 w-8 text-[#96754F]/50" />
                <p className="text-xs text-[#96754F]">لا توجد تقارير واردة</p>
              </div>
            ) : (
              reports.map((report) => {
                const status = STATUS_STYLES[report.status];
                const StatusIcon = status.icon;
                return (
                  <motion.div
                    key={report.id}
                    layout
                    className="rounded-xl border border-[#E5D5BF] p-3 transition hover:bg-[#FAF3E8]/40"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[#96754F]">{report.id}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full ${status.bg} ${status.text} px-2 py-0.5 text-[9px] font-bold`}
                          >
                            <StatusIcon className="h-2.5 w-2.5" />
                            {status.label}
                          </span>
                        </div>
                        <h3 className="mt-1 text-xs font-bold text-[#2D1B0E]">{report.title}</h3>
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#96754F]">
                          <MapPin className="h-2.5 w-2.5" />
                          {report.region} · {report.projectDetails}
                        </p>
                        {report.rejectionReason && (
                          <p className="mt-1 rounded bg-red-50 px-2 py-1 text-[10px] text-red-700">
                            سبب الرفض: {report.rejectionReason}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-left">
                        <p className="text-[10px] text-[#96754F]">التكلفة</p>
                        <p className="text-xs font-extrabold text-[#6B3A1F]">
                          {formatMillions(report.cost)}
                        </p>
                      </div>
                    </div>

                    {report.status === 'pending' && (
                      <div className="mt-2 flex gap-1.5 border-t border-[#E5D5BF]/60 pt-2">
                        <button
                          onClick={() => handleApprove(report.id)}
                          className="flex items-center gap-1 rounded-md bg-[#6B7A4A] px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-[#4D5938]"
                        >
                          <Check className="h-2.5 w-2.5" />
                          موافقة
                        </button>
                        <button
                          onClick={() => handleRejectClick(report)}
                          className="flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-red-700"
                        >
                          <Ban className="h-2.5 w-2.5" />
                          رفض
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })
            )}
          </div>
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
                aria-label="ابحث باسم المشروع أو الموقع"
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم المشروع أو الموقع..."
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

            <button
              onClick={() => setShowFilters((v) => !v)}
              className={`flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition ${
                hasActiveFilters
                  ? 'border-[#B87333] bg-[#B87333]/10 text-[#6B3A1F]'
                  : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:bg-[#FAF3E8]'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              فلاتر
            </button>

            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-10 rounded-lg border border-[#E5D5BF] bg-white px-2.5 text-xs font-medium text-[#6B4A2E] outline-none transition hover:bg-[#FAF3E8] focus:border-[#B87333]"
              aria-label="ترتيب"
            >
              <option value="roi-desc">ROI ↓</option>
              <option value="roi-asc">ROI ↑</option>
              <option value="budget-desc">الميزانية ↓</option>
              <option value="progress">التقدم</option>
              <option value="beneficiaries">المستفيدون</option>
            </select>

            <div className="flex gap-1">
              <button
                onClick={() => handleExport('CSV')}
                className="flex h-10 items-center gap-1 rounded-lg border border-[#E5D5BF] bg-white px-2.5 text-[11px] font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
                title="تصدير CSV"
              >
                <Download className="h-3 w-3" />
                CSV
              </button>
              <button
                onClick={() => handleExport('JSON')}
                className="flex h-10 items-center gap-1 rounded-lg border border-[#E5D5BF] bg-white px-2.5 text-[11px] font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
                title="تصدير JSON"
              >
                <Download className="h-3 w-3" />
                JSON
              </button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#E5D5BF] pt-2">
                  <span className="text-[10px] font-bold text-[#96754F]">تصنيف ROI:</span>
                  {(['all', 'A', 'B', 'C'] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => setFilterGrade(g)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                        filterGrade === g
                          ? 'border-[#B87333] bg-[#B87333] text-white'
                          : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40'
                      }`}
                    >
                      {g === 'all' ? 'الكل' : g}
                    </button>
                  ))}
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
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* PROJECTS TABLE */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5D5BF] p-4">
            <div>
              <p className="text-[10px] font-bold text-[#96754F]">المشاريع الممولة</p>
              <h2 className="text-sm font-extrabold text-[#2D1B0E]">
                {filteredProjects.length} مشروع
              </h2>
            </div>
            <span className="rounded-full bg-[#FAF3E8] px-2.5 py-1 text-[10px] font-bold text-[#96754F]">
              اضغط ROI لعرض التفاصيل
            </span>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-[#FAF3E8] text-[#96754F]">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-[#2D1B0E]">لا توجد مشاريع مطابقة</p>
              <p className="mt-1 text-xs text-[#96754F]">
                {hasActiveFilters ? 'جرّب مسح الفلاتر' : 'ابدأ بإضافة مشروع'}
              </p>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="mt-3 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  مسح الفلاتر
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-right">
                <thead className="bg-[#FAF3E8]">
                  <tr>
                    <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">المشروع</th>
                    <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">الموقع</th>
                    <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">الميزانية</th>
                    <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">المصروف</th>
                    <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">المستفيدون</th>
                    <th className="px-3 py-3 text-center text-[10px] font-bold text-[#96754F]">ROI</th>
                    <th className="px-3 py-3 text-center text-[10px] font-bold text-[#96754F]">إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((p) => {
                    const grade = ROI_GRADE_STYLES[p.roiGrade];
                    return (
                      <tr
                        key={p.id}
                        className="border-t border-[#E5D5BF]/60 transition hover:bg-[#FAF3E8]/60"
                      >
                        <td className="px-3 py-2.5">
                          <p className="text-xs font-bold text-[#2D1B0E]">{p.name}</p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <div className="h-1 w-16 overflow-hidden rounded-full bg-[#E5D5BF]">
                              <div
                                className="h-full rounded-full bg-[#B87333]"
                                style={{ width: `${p.progress}%` }}
                              />
                            </div>
                            <span className="text-[9px] text-[#96754F]">{p.progress}%</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-[#6B4A2E]">{p.location}</td>
                        <td className="px-3 py-2.5 text-xs font-bold text-[#6B3A1F] tabular-nums">
                          {formatMillions(p.budget)}
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-[#6B4A2E] tabular-nums">
                          {formatMillions(p.spent)}
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-[#6B4A2E] tabular-nums">
                          {formatNumber(p.beneficiaries)}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <span
                            className={`inline-grid h-6 w-6 place-items-center rounded-full text-[10px] font-black ring-1 ${grade.bg} ${grade.text} ${grade.ring}`}
                          >
                            {p.roiGrade}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            onClick={() => setSelectedProject(p)}
                            className="flex items-center gap-1 mx-auto rounded-md bg-[#4A6372]/10 px-2 py-1 text-[10px] font-bold text-[#4A6372] transition hover:bg-[#4A6372]/20"
                          >
                            <Calculator className="h-2.5 w-2.5" />
                            ROI
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.section>
      </motion.div>

      {/* ROI MODAL */}
      <AnimatePresence>
        {selectedProject && (
          <ROIModal project={selectedProject} onClose={() => setSelectedProject(null)} />
        )}
      </AnimatePresence>

      {/* REJECT MODAL */}
      <AnimatePresence>
        {rejectingReport && (
          <RejectModal
            report={rejectingReport}
            reason={rejectReason}
            setReason={(v) => {
              setRejectReason(v);
              if (rejectError) setRejectError('');
            }}
            error={rejectError}
            onClose={() => setRejectingReport(null)}
            onConfirm={handleRejectConfirm}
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
            <CheckCircle className="h-4 w-4 shrink-0" />
            {toast}
            <button
              onClick={() => setToast(null)}
              className="ml-1 rounded p-0.5 text-[#96754F] hover:bg-[#FAF3E8]"
              aria-label="إغلاق"
            >
              <X className="h-3 w-3" />
            </button>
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
  sub,
  trend,
}: {
  icon: typeof DollarSign;
  label: string;
  value: string;
  accent: string;
  sub?: string;
  trend?: 'up';
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#E5D5BF] bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-medium text-[#96754F]">{label}</p>
          <p className="mt-0.5 text-lg font-extrabold text-[#2D1B0E] tabular-nums">{value}</p>
          {sub && <p className="mt-0.5 text-[9px] text-[#96754F]">{sub}</p>}
          {trend === 'up' && (
            <p className="mt-0.5 flex items-center gap-0.5 text-[9px] font-bold text-[#6B7A4A]">
              <TrendingUp className="h-2 w-2" />
              أداء جيد
            </p>
          )}
        </div>
        <div
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
          style={{ backgroundColor: `${accent}15`, color: accent }}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ROI Modal
   ============================================================ */
function ROIModal({ project, onClose }: { project: FundedProject; onClose: () => void }) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const grade = ROI_GRADE_STYLES[project.roiGrade];
  const roiBarWidth = Math.min(100, (project.roi / 60) * 100);

  const handleExport = () => {
    const content = {
      project,
      formula: 'ROI = (المستفيدون ÷ التكلفة) × 100',
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id}-roi.json`;
    a.click();
    URL.revokeObjectURL(url);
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
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] p-5 text-white">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-mono text-white/60">{project.id}</p>
              <h2 className="mt-1 text-base font-extrabold">{project.name}</h2>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-white/70">
                <MapPin className="h-2.5 w-2.5" />
                {project.location}
              </p>
            </div>
            <button
              onClick={onClose}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] p-3">
            <p className="text-[10px] font-bold text-[#96754F]">المعادلة</p>
            <p className="mt-1 text-center font-mono text-xs text-[#2D1B0E]">
              ROI = (المستفيدون ÷ التكلفة) × 100
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#E5D5BF] bg-white p-3">
              <p className="text-[10px] text-[#96754F]">التكلفة</p>
              <p className="mt-1 text-sm font-extrabold text-[#6B3A1F]">
                {formatMillions(project.budget)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5D5BF] bg-white p-3">
              <p className="text-[10px] text-[#96754F]">المستفيدون</p>
              <p className="mt-1 text-sm font-extrabold text-[#4A6372]">
                {formatNumber(project.beneficiaries)}
              </p>
            </div>
          </div>

          <div className={`rounded-xl border border-[#6B7A4A]/30 bg-gradient-to-br from-[#6B7A4A]/10 to-white p-4 text-center`}>
            <p className="text-[10px] font-bold text-[#96754F]">النتيجة</p>
            <p className="mt-1 text-3xl font-extrabold text-[#2D1B0E] tabular-nums">
              {project.roi.toFixed(1)}
            </p>
            <div className="mt-2 flex items-center justify-center gap-1.5">
              <span
                className={`inline-grid h-6 w-6 place-items-center rounded-full text-[10px] font-black ring-1 ${grade.bg} ${grade.text} ${grade.ring}`}
              >
                {project.roiGrade}
              </span>
              <span className="text-[10px] font-bold text-[#96754F]">
                تصنيف {project.roiGrade}
              </span>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="text-[#96754F]">مقارنة مع الحد الأقصى</span>
              <span className="font-bold text-[#6B3A1F]">{project.roi.toFixed(1)} / 60</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#E5D5BF]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-l from-[#B87333] to-[#6B7A4A]"
                initial={{ width: 0 }}
                animate={{ width: `${roiBarWidth}%` }}
                transition={{ duration: shouldReduceMotion ? 0 : 1, ease: 'easeOut' }}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 border-t border-[#E5D5BF] bg-[#FAF3E8]/50 p-4">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
          >
            إغلاق
          </button>
          <button
            onClick={handleExport}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg"
          >
            <Download className="h-3.5 w-3.5" />
            تصدير
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ============================================================
   Reject Modal
   ============================================================ */
function RejectModal({
  report,
  reason,
  setReason,
  error,
  onClose,
  onConfirm,
}: {
  report: IncomingReport;
  reason: string;
  setReason: (v: string) => void;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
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
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600">
            <Ban className="h-5 w-5" />
          </div>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-[#96754F] transition hover:bg-[#FAF3E8]"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2 className="text-base font-extrabold text-[#2D1B0E]">رفض التقرير</h2>
        <p className="mt-1 text-xs text-[#96754F]">{report.title}</p>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
            سبب الرفض <span className="text-red-500">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="اذكر سبب الرفض..."
            className={`w-full resize-none rounded-lg border bg-[#FAF3E8] px-3 py-2.5 text-xs leading-5 text-[#2D1B0E] outline-none transition focus:bg-white focus:ring-2 ${
              error
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/20'
            }`}
          />
          {error && (
            <p className="mt-1 flex items-center gap-1 text-[10px] text-red-600">
              <AlertTriangle className="h-3 w-3" />
              {error}
            </p>
          )}
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
          >
            إلغاء
          </button>
          <button
            onClick={onConfirm}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-red-700"
          >
            <Ban className="h-3.5 w-3.5" />
            تأكيد الرفض
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}