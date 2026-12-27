// TODO(costs): connect project APIs when available.
import { useState, useMemo, useDeferredValue, useEffect, useRef } from 'react';
import {
  Plus,
  MapPin,
  DollarSign,
  Clock,
  ChevronLeft,
  Search,
  Calculator,
  LayoutGrid,
  List,
  Columns3,
  TrendingUp,
  Filter,
  X,
  Wallet,
  Building2,
  CheckCircle2,
  Sparkles,
  BarChart3,
  Command,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';
import type { Project, ProjectStatus } from '../../types/project.types';
import CreateProjectModal from './CreateProjectModal';

interface CostsPageProps {
  userRole: UserRole;
}

/* ============================================================
   Data
   ============================================================ */
const INITIAL_PROJECTS: Project[] = [
  {
    id: 'PRJ-001',
    name: 'إعادة بناء 200 وحدة سكنية',
    sector: 'housing',
    pcode: 'SY02',
    regionName: 'حلب - الجلوم',
    status: 'pending_engineer',
    expectedCost: 12500000,
    lowCost: 10800000,
    highCost: 14200000,
    verificationRate: 62,
    roiGrade: 'A',
    createdAt: '2026-02-10',
    createdBy: 'أحمد الخطيب',
  },
  {
    id: 'PRJ-002',
    name: 'تأهيل مستشفى دوما',
    sector: 'health',
    pcode: 'SY14',
    regionName: 'ريف دمشق - دوما',
    status: 'approved',
    expectedCost: 4800000,
    lowCost: 4100000,
    highCost: 5200000,
    verificationRate: 85,
    roiGrade: 'A',
    createdAt: '2026-02-08',
    createdBy: 'أحمد الخطيب',
  },
  {
    id: 'PRJ-003',
    name: 'فتح طريق حلب - دمشق',
    sector: 'infrastructure',
    pcode: 'SY02',
    regionName: 'حلب',
    status: 'completed',
    expectedCost: 2100000,
    lowCost: 1950000,
    highCost: 2300000,
    verificationRate: 100,
    roiGrade: 'B',
    createdAt: '2025-12-15',
    createdBy: 'أحمد الخطيب',
  },
  {
    id: 'PRJ-004',
    name: 'ترميم مدرسة الجلوم الابتدائية',
    sector: 'education',
    pcode: 'SY02',
    regionName: 'حلب - الجلوم',
    status: 'in_progress',
    expectedCost: 1800000,
    lowCost: 1600000,
    highCost: 2000000,
    verificationRate: 78,
    roiGrade: 'B',
    createdAt: '2026-01-20',
    createdBy: 'أحمد الخطيب',
  },
  {
    id: 'PRJ-005',
    name: 'إعادة تأهيل شبكة المياه - حمص',
    sector: 'infrastructure',
    pcode: 'SY04',
    regionName: 'حمص - الوعر',
    status: 'draft',
    expectedCost: 3200000,
    lowCost: 2900000,
    highCost: 3600000,
    verificationRate: 30,
    roiGrade: 'C',
    createdAt: '2026-02-01',
    createdBy: 'أحمد الخطيب',
  },
];

const SECTOR_LABELS: Record<string, string> = {
  housing: 'سكني',
  health: 'صحي',
  education: 'تعليمي',
  infrastructure: 'بنية تحتية',
};

const STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: 'مسودة',
  pending_engineer: 'بانتظار المهندس',
  approved: 'معتمد',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
};

const STATUS_STYLES: Record<ProjectStatus, { bg: string; text: string; dot: string }> = {
  draft: { bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500' },
  pending_engineer: { bg: 'bg-amber-100', text: 'text-amber-800', dot: 'bg-amber-500' },
  approved: { bg: 'bg-[#6B7A4A]/15', text: 'text-[#6B7A4A]', dot: 'bg-[#6B7A4A]' },
  in_progress: { bg: 'bg-[#4A6372]/15', text: 'text-[#4A6372]', dot: 'bg-[#4A6372]' },
  completed: { bg: 'bg-[#6B3A1F]/15', text: 'text-[#6B3A1F]', dot: 'bg-[#6B3A1F]' },
};

const ROI_STYLES: Record<string, string> = {
  A: 'bg-gradient-to-br from-[#6B7A4A] to-[#4D5938] text-white',
  B: 'bg-gradient-to-br from-[#B87333] to-[#8B4513] text-white',
  C: 'bg-gradient-to-br from-[#96754F] to-[#6B4A2E] text-white',
};

const SECTOR_ICONS: Record<string, typeof Building2> = {
  housing: Building2,
  health: CheckCircle2,
  education: Sparkles,
  infrastructure: BarChart3,
};

/* ============================================================
   Types
   ============================================================ */
type ViewMode = 'grid' | 'table' | 'kanban';
type SortKey = 'newest' | 'oldest' | 'cost-desc' | 'cost-asc' | 'verification';

const VIEW_OPTIONS: { id: ViewMode; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'grid', label: 'شبكة', icon: LayoutGrid },
  { id: 'table', label: 'جدول', icon: List },
  { id: 'kanban', label: 'كانبان', icon: Columns3 },
];

/* ============================================================
   Page variants
   ============================================================ */
const pageVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

/* ============================================================
   Helpers
   ============================================================ */
const formatMillions = (n?: number) =>
  n ? `${(n / 1_000_000).toFixed(1)} م. $` : '—';

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('ar-SY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(d));

/* ============================================================
   Main
   ============================================================ */
export default function CostsPage({ userRole }: CostsPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [filterStatus, setFilterStatus] = useState<ProjectStatus | 'all'>('all');
  const [filterSector, setFilterSector] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [showFilters, setShowFilters] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  /* ---------- Ctrl+K focuses search ---------- */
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

  /* ---------- KPIs ---------- */
  const kpis = useMemo(() => {
    const total = projects.reduce((s, p) => s + (p.expectedCost ?? 0), 0);
    const active = projects.filter(
      (p) => p.status === 'approved' || p.status === 'in_progress'
    ).length;
    const completed = projects.filter((p) => p.status === 'completed').length;
    const avgVerification =
      projects.length > 0
        ? Math.round(
            projects.reduce((s, p) => s + p.verificationRate, 0) / projects.length
          )
        : 0;

    return { total, active, completed, avgVerification, count: projects.length };
  }, [projects]);

  /* ---------- Filter + sort ---------- */
  const filtered = useMemo(() => {
    let list = projects;

    if (deferredQuery.trim()) {
      const q = deferredQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.regionName.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
      );
    }
    if (filterStatus !== 'all') list = list.filter((p) => p.status === filterStatus);
    if (filterSector !== 'all') list = list.filter((p) => p.sector === filterSector);

    const sorted = [...list];
    switch (sortKey) {
      case 'newest':
        sorted.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
        break;
      case 'oldest':
        sorted.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
        break;
      case 'cost-desc':
        sorted.sort((a, b) => (b.expectedCost ?? 0) - (a.expectedCost ?? 0));
        break;
      case 'cost-asc':
        sorted.sort((a, b) => (a.expectedCost ?? 0) - (b.expectedCost ?? 0));
        break;
      case 'verification':
        sorted.sort((a, b) => b.verificationRate - a.verificationRate);
        break;
    }
    return sorted;
  }, [projects, deferredQuery, filterStatus, filterSector, sortKey]);

  /* ---------- Group by status for Kanban ---------- */
  const kanbanColumns = useMemo(() => {
    const statuses: ProjectStatus[] = [
      'draft',
      'pending_engineer',
      'approved',
      'in_progress',
      'completed',
    ];
    return statuses.map((s) => ({
      status: s,
      label: STATUS_LABELS[s],
      style: STATUS_STYLES[s],
      items: filtered.filter((p) => p.status === s),
    }));
  }, [filtered]);

  /* ---------- Create handler ---------- */
  const handleCreated = (newProject: Project) => {
    setProjects((prev) => [newProject, ...prev]);
    setIsModalOpen(false);
  };

  const hasActiveFilters =
    filterStatus !== 'all' || filterSector !== 'all' || query.trim() !== '';

  const resetFilters = () => {
    setQuery('');
    setFilterStatus('all');
    setFilterSector('all');
  };

  return (
    <MainLayout userRole={userRole}>
      <motion.div
        className="space-y-6 pb-8"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        {/* ============ HERO ============ */}
        <motion.header
          variants={itemVariants}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] p-6 text-white shadow-xl sm:p-8"
        >
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-10 h-56 w-56 rounded-full bg-[#E8B67A]/15 blur-3xl" />

          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold">
                <Wallet className="h-3.5 w-3.5 text-[#E8B67A]" />
                محفظة المشاريع
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                تقدير التكاليف والمشاريع
              </h1>
              <p className="mt-2 text-sm text-white/75">
                {kpis.count} مشروع · إدارة التكاليف والموازنات بذكاء
              </p>
            </div>

            <motion.button
              whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.02 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              onClick={() => setIsModalOpen(true)}
              className="group flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#B87333] to-[#E8B67A] px-4 py-2.5 text-sm font-bold text-[#2D1B0E] shadow-lg shadow-[#B87333]/30 transition hover:shadow-xl"
            >
              <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
              مشروع جديد
            </motion.button>
          </div>
        </motion.header>

        {/* ============ KPI CARDS ============ */}
        <motion.section
          variants={itemVariants}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          aria-label="ملخص المشاريع"
        >
          <KpiCard
            icon={Wallet}
            label="إجمالي الميزانية"
            value={formatMillions(kpis.total)}
            trend="+12.4%"
            trendUp
            accent="#6B3A1F"
          />
          <KpiCard
            icon={TrendingUp}
            label="مشاريع نشطة"
            value={String(kpis.active)}
            trend="قيد التنفيذ"
            accent="#4A6372"
          />
          <KpiCard
            icon={CheckCircle2}
            label="مكتملة"
            value={String(kpis.completed)}
            trend="+2 هذا الشهر"
            trendUp
            accent="#6B7A4A"
          />
          <KpiCard
            icon={BarChart3}
            label="متوسط التحقق"
            value={`${kpis.avgVerification}%`}
            trend="+5.2%"
            trendUp
            accent="#B87333"
          />
        </motion.section>

        {/* ============ TOOLBAR ============ */}
        <motion.section
          variants={itemVariants}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#96754F]" />
              <input
                aria-label="ابحث بالاسم، المنطقة، أو المعرّف"
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالاسم، المنطقة، أو المعرّف..."
                className="h-10 w-full rounded-lg border border-[#E5D5BF] bg-[#FAF3E8] pr-10 pl-16 text-sm text-[#2D1B0E] placeholder-[#96754F] transition focus:border-[#B87333] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
              />
              {query ? (
                <button
                  onClick={() => setQuery('')}
                  className="absolute left-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-[#96754F] hover:bg-[#E5D5BF]/50"
                  aria-label="مسح البحث"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="absolute left-2 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded border border-[#E5D5BF] bg-[#FAF3E8] px-1.5 py-0.5 text-[10px] font-mono text-[#96754F] sm:flex">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              )}
            </div>

            {/* Filter toggle */}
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
              {hasActiveFilters && (
                <span className="grid h-4 w-4 place-items-center rounded-full bg-[#B87333] text-[9px] font-bold text-white">
                  {(filterStatus !== 'all' ? 1 : 0) +
                    (filterSector !== 'all' ? 1 : 0)}
                </span>
              )}
            </button>

            {/* Sort */}
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-10 rounded-lg border border-[#E5D5BF] bg-white px-2.5 text-xs font-medium text-[#6B4A2E] outline-none transition hover:bg-[#FAF3E8] focus:border-[#B87333]"
              aria-label="ترتيب"
            >
              <option value="newest">الأحدث</option>
              <option value="oldest">الأقدم</option>
              <option value="cost-desc">الأعلى تكلفة</option>
              <option value="cost-asc">الأقل تكلفة</option>
              <option value="verification">نسبة التحقق</option>
            </select>

            {/* View switcher */}
            <div className="flex items-center gap-0.5 rounded-lg border border-[#E5D5BF] bg-white p-0.5">
              {VIEW_OPTIONS.map((v) => {
                const Icon = v.icon;
                const active = viewMode === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setViewMode(v.id)}
                    className={`grid h-8 w-8 place-items-center rounded-md transition ${
                      active
                        ? 'bg-[#6B3A1F] text-white shadow-sm'
                        : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                    }`}
                    aria-label={v.label}
                    aria-pressed={active}
                    title={v.label}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expanded filters */}
          <AnimatePresence initial={false}>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E5D5BF] pt-3">
                  <span className="text-[11px] font-bold text-[#96754F]">الحالة:</span>
                  {(['all', 'draft', 'pending_engineer', 'approved', 'in_progress', 'completed'] as const).map(
                    (s) => (
                      <button
                        key={s}
                        onClick={() => setFilterStatus(s)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                          filterStatus === s
                            ? 'border-[#B87333] bg-[#B87333] text-white'
                            : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40'
                        }`}
                      >
                        {s === 'all' ? 'الكل' : STATUS_LABELS[s]}
                      </button>
                    )
                  )}

                  <span className="mx-1 h-4 w-px bg-[#E5D5BF]" />

                  <span className="text-[11px] font-bold text-[#96754F]">القطاع:</span>
                  {(['all', 'housing', 'health', 'education', 'infrastructure'] as const).map(
                    (s) => (
                      <button
                        key={s}
                        onClick={() => setFilterSector(s)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                          filterSector === s
                            ? 'border-[#6B3A1F] bg-[#6B3A1F] text-white'
                            : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#6B3A1F]/40'
                        }`}
                      >
                        {s === 'all' ? 'الكل' : SECTOR_LABELS[s]}
                      </button>
                    )
                  )}

                  {hasActiveFilters && (
                    <button
                      onClick={resetFilters}
                      className="ml-auto flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 transition hover:bg-red-100"
                    >
                      <X className="h-3 w-3" />
                      مسح
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* ============ RESULTS ============ */}
        <AnimatePresence mode="wait">
          {filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-[#E5D5BF] bg-white p-12 text-center"
            >
              <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#FAF3E8]">
                <Calculator className="h-8 w-8 text-[#96754F]" />
              </div>
              <p className="text-lg font-bold text-[#2D1B0E]">لا توجد مشاريع مطابقة</p>
              <p className="mt-1 text-sm text-[#96754F]">
                {hasActiveFilters
                  ? 'جرّب تعديل الفلاتر أو كلمة البحث'
                  : 'ابدأ بإنشاء أول مشروع لك'}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="rounded-lg border border-[#E5D5BF] bg-white px-4 py-2 text-sm font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
                  >
                    مسح الفلاتر
                  </button>
                )}
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow transition hover:shadow-lg"
                >
                  <Plus className="h-4 w-4" />
                  مشروع جديد
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key={viewMode} variants={pageVariants} initial="hidden" animate="visible">
              {viewMode === 'grid' && <GridView projects={filtered} />}
              {viewMode === 'table' && <TableView projects={filtered} />}
              {viewMode === 'kanban' && <KanbanView columns={kanbanColumns} />}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ============ Create modal ============ */}
      <CreateProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleCreated}
      />
    </MainLayout>
  );
}

/* ============================================================
   KPI Card
   ============================================================ */
function KpiCard({
  icon: Icon,
  label,
  value,
  trend,
  trendUp,
  accent,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  accent: string;
}) {
  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -3 }}
      className="group relative overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm transition hover:border-[#B87333] hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#96754F]">{label}</p>
          <p className="mt-1.5 text-xl font-extrabold tracking-tight text-[#2D1B0E]">
            {value}
          </p>
          {trend && (
            <p
              className={`mt-1 flex items-center gap-1 text-[10px] font-bold ${
                trendUp ? 'text-[#6B7A4A]' : 'text-[#96754F]'
              }`}
            >
              {trendUp && <TrendingUp className="h-2.5 w-2.5" />}
              {trend}
            </p>
          )}
        </div>
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg"
          style={{ backgroundColor: `${accent}15`, color: accent }}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div
        className="absolute inset-x-0 bottom-0 h-[2px] opacity-0 transition-opacity group-hover:opacity-100"
        style={{ background: accent }}
      />
    </motion.div>
  );
}

/* ============================================================
   Grid View
   ============================================================ */
function GridView({ projects }: { projects: Project[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {projects.map((p, i) => (
        <ProjectCard key={p.id} project={p} index={i} />
      ))}
    </div>
  );
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const status = STATUS_STYLES[project.status];
  const SectorIcon = SECTOR_ICONS[project.sector] ?? Building2;

  return (
    <motion.div variants={itemVariants}>
      <Link
        to={`/costs/${project.id}`}
        className="group relative block overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-[#B87333] hover:shadow-xl"
      >
        {/* Glow on hover */}
        <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#E8B67A]/0 blur-2xl transition-all duration-500 group-hover:bg-[#E8B67A]/40" />

        <div className="relative mb-3 flex items-start justify-between gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#FAF3E8] to-[#E5D5BF] text-[#6B3A1F] shadow-sm">
            <SectorIcon className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-1.5">
            {project.roiGrade && (
              <span
                className={`grid h-7 w-7 place-items-center rounded-full text-[10px] font-bold shadow-sm ${ROI_STYLES[project.roiGrade]}`}
                title={`ROI ${project.roiGrade}`}
              >
                {project.roiGrade}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full ${status.bg} px-2 py-1 text-[10px] font-bold ${status.text}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
              {STATUS_LABELS[project.status]}
            </span>
          </div>
        </div>

        <h3 className="mb-1 line-clamp-2 text-sm font-bold text-[#2D1B0E] transition group-hover:text-[#6B3A1F]">
          {project.name}
        </h3>
        <p className="mb-3 text-[10px] font-mono text-[#96754F]">{project.id}</p>

        <div className="space-y-2 text-xs text-[#6B4A2E]">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#96754F]" />
            <span className="truncate">{project.regionName}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5 text-[#96754F]" />
              <span className="font-bold text-[#6B3A1F]">
                {formatMillions(project.expectedCost)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#96754F]" />
              <span className="text-[10px]">{formatDate(project.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Verification bar */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[10px]">
            <span className="text-[#96754F]">نسبة التحقق</span>
            <span className="font-bold text-[#6B3A1F]">
              {project.verificationRate}%
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#E5D5BF]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-l from-[#B87333] to-[#6B3A1F]"
              initial={{ width: 0 }}
              animate={{ width: `${project.verificationRate}%` }}
              transition={{ duration: 0.8, delay: 0.2 + index * 0.05 }}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#E5D5BF]/60 pt-3">
          <span className="rounded-md bg-[#FAF3E8] px-2 py-0.5 text-[10px] font-medium text-[#6B4A2E]">
            {SECTOR_LABELS[project.sector]}
          </span>
          <span className="flex items-center gap-1 text-[10px] font-bold text-[#B87333] transition group-hover:gap-2">
            التفاصيل
            <ChevronLeft className="h-3 w-3" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

/* ============================================================
   Table View
   ============================================================ */
function TableView({ projects }: { projects: Project[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead className="bg-[#FAF3E8] text-[11px] font-bold text-[#96754F]">
            <tr>
              <th className="px-4 py-3 text-right">المشروع</th>
              <th className="px-4 py-3 text-right">المنطقة</th>
              <th className="px-4 py-3 text-right">القطاع</th>
              <th className="px-4 py-3 text-right">التكلفة</th>
              <th className="px-4 py-3 text-right">التحقق</th>
              <th className="px-4 py-3 text-right">ROI</th>
              <th className="px-4 py-3 text-right">الحالة</th>
              <th className="px-4 py-3 text-right">التاريخ</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => {
              const status = STATUS_STYLES[p.status];
              return (
                <tr
                  key={p.id}
                  className="group cursor-pointer border-t border-[#E5D5BF] transition hover:bg-[#FAF3E8]/70"
                >
                  <td className="px-4 py-3">
                    <Link to={`/costs/${p.id}`} className="block">
                      <p className="text-sm font-bold text-[#2D1B0E] group-hover:text-[#6B3A1F]">
                        {p.name}
                      </p>
                      <p className="text-[10px] font-mono text-[#96754F]">{p.id}</p>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6B4A2E]">{p.regionName}</td>
                  <td className="px-4 py-3 text-xs text-[#6B4A2E]">
                    {SECTOR_LABELS[p.sector]}
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-[#6B3A1F]">
                    {formatMillions(p.expectedCost)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E5D5BF]">
                        <div
                          className="h-full rounded-full bg-[#B87333]"
                          style={{ width: `${p.verificationRate}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-[#6B4A2E]">
                        {p.verificationRate}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {p.roiGrade && (
                      <span
                        className={`inline-grid h-6 w-6 place-items-center rounded-full text-[9px] font-bold ${ROI_STYLES[p.roiGrade]}`}
                      >
                        {p.roiGrade}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full ${status.bg} px-2 py-0.5 text-[10px] font-bold ${status.text}`}
                    >
                      <span className={`h-1 w-1 rounded-full ${status.dot}`} />
                      {STATUS_LABELS[p.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[10px] text-[#96754F]">
                    {formatDate(p.createdAt)}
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
   Kanban View
   ============================================================ */
function KanbanView({
  columns,
}: {
  columns: {
    status: ProjectStatus;
    label: string;
    style: typeof STATUS_STYLES[ProjectStatus];
    items: Project[];
  }[];
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
      {columns.map((col) => (
        <div
          key={col.status}
          className="flex flex-col rounded-2xl border border-[#E5D5BF] bg-[#FAF3E8]/50 p-2"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${col.style.dot}`} />
              <p className="text-[11px] font-bold text-[#2D1B0E]">{col.label}</p>
            </div>
            <span className="grid h-4 min-w-[16px] place-items-center rounded-full bg-white px-1 text-[9px] font-bold text-[#96754F]">
              {col.items.length}
            </span>
          </div>
          <div className="space-y-2">
            {col.items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#E5D5BF] bg-white/50 p-3 text-center text-[10px] text-[#96754F]">
                لا مشاريع
              </p>
            ) : (
              col.items.map((p) => (
                <Link
                  key={p.id}
                  to={`/costs/${p.id}`}
                  className="block rounded-lg border border-[#E5D5BF] bg-white p-2.5 text-right shadow-sm transition hover:-translate-y-0.5 hover:border-[#B87333] hover:shadow-md"
                >
                  <p className="line-clamp-2 text-[11px] font-bold text-[#2D1B0E]">
                    {p.name}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[9px] font-bold text-[#6B3A1F]">
                      {formatMillions(p.expectedCost)}
                    </span>
                    {p.roiGrade && (
                      <span
                        className={`grid h-4 w-4 place-items-center rounded-full text-[8px] font-bold ${ROI_STYLES[p.roiGrade]}`}
                      >
                        {p.roiGrade}
                      </span>
                    )}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}