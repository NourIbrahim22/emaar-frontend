import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { VerificationReport } from './VerificationReport';
import { getMyFieldTasks, updateFieldTask } from '../../lib/api';
import { useMemo, useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ClipboardList,
  MapPin,
  Navigation,
  ShieldAlert,
  X,
  Search,
  Filter,
  LayoutGrid,
  List,
  Map as MapIcon,
  Play,
  AlertTriangle,
  Check,
  ChevronLeft,
  Command,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

/* ============================================================
   Types
   ============================================================ */
interface FieldTasksPageProps {
  userRole: UserRole;
}

type TaskStatus = 'pending' | 'in_progress' | 'completed';
type TaskPriority = 'high' | 'medium' | 'low';
type StatusFilter = 'all' | TaskStatus;
type ViewMode = 'grid' | 'list' | 'map';
type SortKey = 'priority' | 'due' | 'recent' | 'location';

interface FieldTask {
  id: string;
  assessment_id: string;
  location: string;
  coordinates: { lat: number; lng: number };
  reason: string;
  recheck: boolean;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  assigned_to: string;
  created_at: string;
}

/* ============================================================
   Style maps
   ============================================================ */
const PRIORITY_STYLES: Record<TaskPriority, { bg: string; text: string; dot: string; label: string; icon: typeof AlertTriangle }> = {
  high: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500', label: 'عاجلة', icon: AlertTriangle },
  medium: { bg: 'bg-amber-50', text: 'text-amber-800', dot: 'bg-amber-500', label: 'متوسطة', icon: Clock3 },
  low: { bg: 'bg-[#6B7A4A]/10', text: 'text-[#6B7A4A]', dot: 'bg-[#6B7A4A]', label: 'عادية', icon: CheckCircle2 },
};

const STATUS_STYLES: Record<TaskStatus, { bg: string; text: string; dot: string; label: string }> = {
  pending: { bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-400', label: 'بانتظار التنفيذ' },
  in_progress: { bg: 'bg-[#4A6372]/15', text: 'text-[#4A6372]', dot: 'bg-[#4A6372]', label: 'قيد التنفيذ' },
  completed: { bg: 'bg-[#6B7A4A]/15', text: 'text-[#6B7A4A]', dot: 'bg-[#6B7A4A]', label: 'مكتملة' },
};

const STATUS_FILTERS: { key: StatusFilter; label: string; icon: typeof ClipboardList }[] = [
  { key: 'all', label: 'الكل', icon: ClipboardList },
  { key: 'pending', label: 'بانتظار التنفيذ', icon: Clock3 },
  { key: 'in_progress', label: 'قيد التنفيذ', icon: ShieldAlert },
  { key: 'completed', label: 'مكتملة', icon: CheckCircle2 },
];

const VIEW_OPTIONS: { id: ViewMode; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'grid', label: 'شبكة', icon: LayoutGrid },
  { id: 'list', label: 'قائمة', icon: List },
  { id: 'map', label: 'خريطة', icon: MapIcon },
];

/* ============================================================
   Helpers
   ============================================================ */
const formatDate = (d: string) => !d ? "—" :
  new Intl.DateTimeFormat('ar-SY', { day: 'numeric', month: 'short' }).format(new Date(d));

const isOverdue = (due: string) => new Date(due) < new Date() && new Date(due).toDateString() !== new Date().toDateString();

const isDueSoon = (due: string) => {
  const diff = new Date(due).getTime() - new Date().getTime();
  const days = diff / (1000 * 60 * 60 * 24);
  return days >= 0 && days <= 2;
};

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
   Main
   ============================================================ */
export default function FieldTasksPage({ userRole }: FieldTasksPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  const { user } = useAuth();
  const [reportTask, setReportTask] = useState<FieldTask | null>(null);
  const [message, setMessage] = useState('');
  const { data: tasks = [], isLoading, isError, refetch: loadTasks } = useQuery({
    queryKey: ['my-field-tasks', user?.id],
    queryFn: getMyFieldTasks,
    enabled: Boolean(user?.id),
    gcTime: 0,
    refetchInterval: 10000,
    refetchOnWindowFocus: 'always',
    select: (rows): FieldTask[] => rows.map(row => ({
      id: row.id, assessment_id: row.asset, location: row.location,
      coordinates: { lng: row.coordinates[0], lat: row.coordinates[1] },
      recheck: Boolean(row.recheck_reason),
      reason: [row.recheck_reason && 'إعادة تحقق · سبب الرفض: ' + row.recheck_reason, row.security_warning]
        .filter(Boolean).join(' · ') || '—', status: row.status,
      priority: row.priority, due_date: row.due_date ?? '', created_at: row.created_at ?? '',
      assigned_to: row.assigned_user_name ?? '—',
    })),
  });
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortKey, setSortKey] = useState<SortKey>('recent');
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const selectedTask = tasks.find(task => task.id === openTaskId) ?? null;
  const setSelectedTask = (task: FieldTask | null) => setOpenTaskId(task?.id ?? null);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);
  const [showFilters, setShowFilters] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');

  const searchRef = useRef<HTMLInputElement>(null);

  /* ---------- Ctrl+K ---------- */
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

  /* ---------- Counts ---------- */
  const counts = useMemo(
    () => ({
      all: tasks.length,
      pending: tasks.filter((t) => t.status === 'pending').length,
      in_progress: tasks.filter((t) => t.status === 'in_progress').length,
      completed: tasks.filter((t) => t.status === 'completed').length,
    }),
    [tasks]
  );

  /* ---------- KPIs ---------- */
  const kpis = useMemo(() => {
    const overdue = tasks.filter((t) => isOverdue(t.due_date) && t.status !== 'completed').length;
    const dueSoon = tasks.filter((t) => isDueSoon(t.due_date) && t.status !== 'completed').length;
    const completionRate =
      tasks.length > 0 ? Math.round((counts.completed / tasks.length) * 100) : 0;
    return { overdue, dueSoon, completionRate };
  }, [tasks, counts]);

  /* ---------- Filter + sort ---------- */
  const filteredTasks = useMemo(() => {
    let list = tasks;
    if (filter !== 'all') list = list.filter((t) => t.status === filter);
    if (priorityFilter !== 'all') list = list.filter((t) => t.priority === priorityFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q) ||
          t.reason.toLowerCase().includes(q) ||
          t.assigned_to.toLowerCase().includes(q) ||
          t.assessment_id.includes(q)
      );
    }

    const order: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
    const sorted = [...list];
    switch (sortKey) {
      case 'priority':
        sorted.sort((a, b) => order[a.priority] - order[b.priority]);
        break;
      case 'due':
        sorted.sort((a, b) => +new Date(a.due_date) - +new Date(b.due_date));
        break;
      case 'recent':
        sorted.sort((a, b) => Number(b.recheck) - Number(a.recheck)
          || +new Date(b.created_at) - +new Date(a.created_at));
        break;
      case 'location':
        sorted.sort((a, b) => a.location.localeCompare(b.location, 'ar'));
        break;
    }
    return sorted;
  }, [tasks, filter, priorityFilter, query, sortKey]);

  /* ---------- Actions ---------- */
  const updateStatus = async (taskId: string, status: TaskStatus) => {
    try {
      if (status === 'completed') {
        if (selectedTask?.status !== 'completed') setReportTask(selectedTask);
        return;
      }
      await updateFieldTask(taskId, status);
    } catch (error) {
      window.alert(String(error));
      return;
    }
    void loadTasks();
  };

  const resetFilters = () => {
    setFilter('all');
    setPriorityFilter('all');
    setQuery('');
  };

  const hasActiveFilters =
    filter !== 'all' || priorityFilter !== 'all' || query.trim() !== '';

  /* ============================================================
     Render
     ============================================================ */
  return (
    <MainLayout userRole={userRole}>
      {message && <p role="status" className="p-3 font-bold text-[#6B4A2E]">{message}</p>}
      {reportTask && <VerificationReport taskId={reportTask.id} location={reportTask.location}
        close={() => setReportTask(null)} sent={() => {
          setSelectedTask(null);
          setReportTask(null);
          setMessage('تم إرسال تقرير التحقق');
          void loadTasks();
        }} />}
      <motion.main
        dir="rtl"
        className="space-y-6 pb-8"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        {/* ============ HERO ============ */}
        <motion.header
          variants={itemVariants}
          className="page-banner"
        >
          <div className="pointer-events-none absolute -left-12 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 right-10 h-48 w-48 rounded-full bg-[#E8B67A]/15 blur-3xl" />

          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#E8B67A]">
                <Navigation className="h-4 w-4" />
                التحقق على أرض الواقع
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                المهام الميدانية
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                تابع مهام التحقق، واعرف مواقعها وأسباب إحالتها، ثم افتح تفاصيل كل مهمة عند الحاجة.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur">
                <p className="text-[10px] font-semibold text-white/60">إجمالي المهام</p>
                <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{counts.all}</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur">
                <p className="text-[10px] font-semibold text-white/60">نسبة الإنجاز</p>
                <p className="mt-0.5 flex items-baseline gap-1 text-2xl font-extrabold tabular-nums">
                  {kpis.completionRate}
                  <span className="text-xs opacity-60">%</span>
                </p>
              </div>
            </div>
          </div>
        </motion.header>

        {/* ============ ALERTS ============ */}
        {(kpis.overdue > 0 || kpis.dueSoon > 0) && (
          <motion.div
            variants={itemVariants}
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {kpis.overdue > 0 && (
              <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                <span className="text-red-800">
                  <strong>{kpis.overdue}</strong> مهام متأخرة تحتاج تدخلاً فورياً
                </span>
              </div>
            )}
            {kpis.dueSoon > 0 && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
                <Clock3 className="h-4 w-4 shrink-0 text-amber-600" />
                <span className="text-amber-800">
                  <strong>{kpis.dueSoon}</strong> مهام تستحق خلال يومين
                </span>
              </div>
            )}
          </motion.div>
        )}

        {/* ============ STATUS TABS ============ */}
        <motion.section variants={itemVariants} aria-label="تصفية المهام">
          <div className="overflow-x-auto">
            <div
              role="tablist"
              aria-label="حالة المهمة"
              className="inline-flex min-w-max gap-1 rounded-2xl border border-[#E5D5BF] bg-white p-1.5 shadow-sm"
            >
              {STATUS_FILTERS.map(({ key, label, icon: Icon }) => {
                const isSelected = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setFilter(key)}
                    className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${
                      isSelected ? 'text-white' : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="field-task-status-tab"
                        className="absolute inset-0 rounded-xl bg-gradient-to-l from-[#6B3A1F] to-[#B87333]"
                        transition={{ type: 'spring', stiffness: 350, damping: 32 }}
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-4 w-4 ${
                        isSelected ? 'text-[#E8B67A]' : ''
                      }`}
                    />
                    <span className="relative z-10">{label}</span>
                    <span
                      className={`relative z-10 min-w-5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-[#FAF3E8] text-[#96754F]'
                      }`}
                    >
                      {counts[key]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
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
                aria-label="ابحث بالموقع، الفريق، أو رقم المهمة"
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالموقع، الفريق، أو رقم المهمة..."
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

            {/* Filter */}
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
                  {(filter !== 'all' ? 1 : 0) + (priorityFilter !== 'all' ? 1 : 0)}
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
              <option value="priority">الأولوية</option>
              <option value="due">الاستحقاق</option>
              <option value="recent">الأحدث</option>
              <option value="location">الموقع</option>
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
                  <span className="text-[11px] font-bold text-[#96754F]">الأولوية:</span>
                  {(['all', 'high', 'medium', 'low'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPriorityFilter(p)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        priorityFilter === p
                          ? 'border-[#B87333] bg-[#B87333] text-white'
                          : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40'
                      }`}
                    >
                      {p === 'all' ? 'الكل' : PRIORITY_STYLES[p].label}
                    </button>
                  ))}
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
          {isLoading ? (
            <p role="status" key="loading" className="p-4 text-center text-[#6B4A2E]">جارٍ تحميل المهام الميدانية...</p>
          ) : isError && !tasks.length ? (
            <p role="alert" key="error" className="p-4 text-center text-[#6B4A2E]">
              تعذّر تحميل المهام الميدانية. <button className="underline" onClick={() => void loadTasks()}>إعادة المحاولة</button>
            </p>
          ) : filteredTasks.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-[#E5D5BF] bg-white p-12 text-center shadow-sm"
            >
              <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#6B7A4A]/10 text-[#6B7A4A]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="text-lg font-bold text-[#2D1B0E]">لا توجد مهام مطابقة</h2>
              <p className="mt-1 text-sm text-[#96754F]">
                {hasActiveFilters
                  ? 'جرّب تعديل الفلاتر أو كلمة البحث'
                  : 'ستظهر المهام هنا عند توفرها'}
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
          ) : (
            <motion.section
              key={viewMode}
              layout
              variants={pageVariants}
              initial="hidden"
              animate="visible"
              aria-label="قائمة المهام"
            >
              {viewMode === 'grid' && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                  {filteredTasks.map((task, i) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      index={i}
                      onOpen={() => setSelectedTask(task)}
                    />
                  ))}
                </div>
              )}
              {viewMode === 'list' && (
                <div className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
                  {filteredTasks.map((task) => {
                    const overdue = isOverdue(task.due_date) && task.status !== 'completed';
                    const status = STATUS_STYLES[task.status];
                    const priority = PRIORITY_STYLES[task.priority];
                    return (
                      <button
                        key={task.id}
                        onClick={() => setSelectedTask(task)}
                        className="flex w-full items-center gap-3 border-b border-[#E5D5BF]/60 p-3 text-right transition last:border-b-0 hover:bg-[#FAF3E8]/60"
                      >
                        <span className={`h-2 w-2 shrink-0 rounded-full ${priority.dot}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-xs font-bold text-[#2D1B0E]">
                              {task.location}
                            </p>
                            <span className="text-[10px] text-[#96754F]">
                              {task.id}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[10px] text-[#96754F]">
                            {task.reason}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full ${status.bg} px-2 py-0.5 text-[10px] font-bold ${status.text}`}
                        >
                          {status.label}
                        </span>
                        <span
                          className={`hidden shrink-0 items-center gap-1 text-[10px] sm:flex ${
                            overdue ? 'text-red-600 font-bold' : 'text-[#96754F]'
                          }`}
                        >
                          <CalendarDays className="h-3 w-3" />
                          {formatDate(task.due_date)}
                        </span>
                        <ChevronLeft className="h-4 w-4 shrink-0 text-[#96754F]" />
                      </button>
                    );
                  })}
                </div>
              )}
              {viewMode === 'map' && (
                <div className="relative overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
                  <div className="relative aspect-[16/9] bg-gradient-to-br from-[#4D5938] via-[#7B5B4A] to-[#3E2A20]">
                    <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(28deg,transparent_44%,#C38D4C_45%,#C38D4C_47%,transparent_48%),linear-gradient(145deg,transparent_38%,#C38D4C_39%,#C38D4C_41%,transparent_42%),repeating-linear-gradient(0deg,transparent_0_22px,#3E2A20_23px_25px)]" />
                    {filteredTasks.map((task, i) => {
                      const top = 20 + ((i * 17) % 60);
                      const left = 10 + ((i * 23) % 80);
                      const status = STATUS_STYLES[task.status];
                      return (
                        <motion.button
                          key={task.id}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: i * 0.08 }}
                          onClick={() => setSelectedTask(task)}
                          className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center"
                          style={{ top: `${top}%`, left: `${left}%` }}
                          aria-label={task.location}
                        >
                          <span className="relative">
                            <span className={`absolute inset-0 animate-ping rounded-full ${status.dot} opacity-40`} />
                            <span className={`relative grid h-8 w-8 place-items-center rounded-full ${status.dot} text-white shadow-lg ring-2 ring-white`}>
                              <MapPin className="h-3.5 w-3.5" />
                            </span>
                          </span>
                        </motion.button>
                      );
                    })}
                    <div className="absolute inset-x-0 bottom-0 flex justify-center p-3">
                      <div className="flex items-center gap-3 rounded-full bg-white/95 px-3 py-1.5 text-[10px] shadow-md backdrop-blur">
                        {Object.entries(STATUS_STYLES).map(([k, s]) => (
                          <span key={k} className="flex items-center gap-1">
                            <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                            {s.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </motion.main>

      {/* ============ DRAWER ============ */}
      <AnimatePresence>
        {selectedTask && (
          <TaskDetailsDrawer
            key={selectedTask.id}
            task={selectedTask}
            reduceMotion={shouldReduceMotion}
            onClose={() => setSelectedTask(null)}
            onUpdateStatus={updateStatus}
          />
        )}
      </AnimatePresence>
    </MainLayout>
  );
}

/* ============================================================
   Task Card
   ============================================================ */
function TaskCard({
  task,
  onOpen,
}: {
  task: FieldTask;
  index: number;
  onOpen: () => void;
}) {
  const status = STATUS_STYLES[task.status];
  const priority = PRIORITY_STYLES[task.priority];
  const PriorityIcon = priority.icon;
  const overdue = isOverdue(task.due_date) && task.status !== 'completed';
  const dueSoon = isDueSoon(task.due_date) && task.status !== 'completed';

  return (
    <motion.div variants={itemVariants} className="h-full">
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-[#B87333] hover:shadow-lg">
        {/* Header */}
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#FAF3E8] to-[#E5D5BF] text-[#6B3A1F] shadow-sm">
              <MapPin className="h-4 w-4" />
              <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ${priority.dot} ring-2 ring-white`} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono text-[#96754F]">
                {task.id} · تقييم {task.assessment_id}
              </p>
              <h3 className="mt-0.5 truncate text-sm font-extrabold text-[#2D1B0E]">
                {task.location}
              </h3>
            </div>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-transparent ${priority.bg} px-2 py-1 text-[10px] font-extrabold ${priority.text}`}
          >
            <PriorityIcon className="h-2.5 w-2.5" />
            {priority.label}
          </span>
        </div>

        {/* Reason */}
        <div className="mb-3 rounded-xl bg-[#FAF3E8] p-2.5">
          <p className="text-[9px] font-bold uppercase tracking-wider text-[#96754F]">
            سبب التحقق
          </p>
          <p className="mt-0.5 text-[11px] font-semibold leading-5 text-[#2D1B0E]">
            {task.reason}
          </p>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full ${status.bg} px-2 py-1 font-bold ${status.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
          <span
            className={`inline-flex items-center gap-1 ${
              overdue
                ? 'font-bold text-red-600'
                : dueSoon
                ? 'font-bold text-amber-600'
                : 'text-[#96754F]'
            }`}
          >
            <CalendarDays className="h-3 w-3" />
            {formatDate(task.due_date)}
            {overdue && ' · متأخرة'}
            {dueSoon && !overdue && ' · قريباً'}
          </span>
        </div>

        {/* Actions */}
        <div className="mt-3 flex gap-2 border-t border-[#E5D5BF]/60 pt-3">
          <button
            onClick={onOpen}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-2 text-[11px] font-bold text-white shadow-sm transition hover:shadow-md"
          >
            التفاصيل
            <ArrowLeft className="h-3 w-3" />
          </button>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${task.coordinates.lat},${task.coordinates.lng}`}
            target="_blank"
            rel="noreferrer"
            className="grid h-8 w-8 place-items-center rounded-lg border border-[#E5D5BF] bg-white text-[#6B4A2E] transition hover:border-[#B87333] hover:bg-[#FAF3E8] hover:text-[#B87333]"
            aria-label="عرض على الخريطة"
          >
            <MapPin className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </motion.div>
  );
}

/* ============================================================
   Drawer
   ============================================================ */
function TaskDetailsDrawer({
  task,
  reduceMotion,
  onClose,
  onUpdateStatus,
}: {
  task: FieldTask;
  reduceMotion: boolean;
  onClose: () => void;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
}) {
  const status = STATUS_STYLES[task.status];
  const priority = PRIORITY_STYLES[task.priority];
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${task.coordinates.lat},${task.coordinates.lng}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex justify-end bg-[#1A0F0A]/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="field-task-drawer-title"
        dir="rtl"
        initial={{ x: reduceMotion ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduceMotion ? 0 : '100%' }}
        transition={{
          type: reduceMotion ? 'tween' : 'spring',
          damping: 28,
          stiffness: 260,
        }}
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E5D5BF] bg-gradient-to-l from-[#FAF3E8] to-white px-6 py-5">
          <div className="min-w-0">
            <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#6B3A1F]/10 px-2.5 py-1 text-[10px] font-bold text-[#6B3A1F]">
              <ClipboardList className="h-3 w-3" />
              {task.id} · تقييم {task.assessment_id}
            </span>
            <h2
              id="field-task-drawer-title"
              className="truncate text-lg font-extrabold text-[#2D1B0E]"
            >
              {task.location}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-full border border-transparent px-3 py-1.5 text-[11px] font-bold ${priority.bg} ${priority.text}`}
            >
              أولوية {priority.label}
            </span>
            <span
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${status.bg} ${status.text}`}
            >
              {status.label}
            </span>
          </div>

          <div className="rounded-2xl border border-[#E5D5BF] bg-[#FAF3E8] p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#96754F]">
              سبب الإحالة
            </p>
            <p className="mt-1.5 text-sm font-semibold leading-6 text-[#2D1B0E]">
              {task.reason}
            </p>
          </div>

          <dl className="divide-y divide-[#E5D5BF]/60 overflow-hidden rounded-2xl border border-[#E5D5BF] px-4">
            <DetailRow label="الفريق المكلّف" value={task.assigned_to} />
            <DetailRow label="رقم التقييم" value={task.assessment_id} />
            <DetailRow label="تاريخ الإنشاء" value={formatDate(task.created_at)} />
            <DetailRow label="الموعد النهائي" value={formatDate(task.due_date)} />
            <DetailRow
              label="الإحداثيات"
              value={`${task.coordinates.lat.toFixed(4)}, ${task.coordinates.lng.toFixed(4)}`}
              dir="ltr"
            />
          </dl>

          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E5D5BF] bg-white px-4 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:border-[#B87333] hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
          >
            <Navigation className="h-3.5 w-3.5" />
            فتح الموقع في خرائط Google
          </a>

          {/* Quick status actions */}
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#96754F]">
              تحديث الحالة
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['pending', 'in_progress', 'completed'] as TaskStatus[]).map((s) => {
                const st = STATUS_STYLES[s];
                const active = task.status === s;
                const Icon = s === 'pending' ? Clock3 : s === 'in_progress' ? Play : Check;
                return (
                  <button
                    key={s}
                    onClick={() => onUpdateStatus(task.id, s)}
                    className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-[10px] font-bold transition ${
                      active
                        ? 'border-[#B87333] bg-[#E8B67A]/20 text-[#6B3A1F]'
                        : 'border-[#E5D5BF] bg-white text-[#96754F] hover:border-[#B87333]/40 hover:bg-[#FAF3E8]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {s === 'completed' && !active ? 'إرسال تقرير التحقق' : st.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 border-t border-[#E5D5BF] bg-white p-4">
          <button
            onClick={onClose}
            className="min-h-11 flex-1 rounded-xl border border-[#E5D5BF] bg-white px-4 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
          >
            إغلاق
          </button>
          <Link
            to={`/field-tasks/${task.id}`}
            onClick={onClose}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 text-xs font-extrabold text-white shadow-md transition hover:shadow-lg"
          >
            فتح نموذج التحقق
            <ArrowDownLeft className="h-3.5 w-3.5" />
          </Link>
        </div>
      </motion.aside>
    </motion.div>
  );
}

/* ============================================================
   Detail Row
   ============================================================ */
function DetailRow({
  label,
  value,
  dir,
}: {
  label: string;
  value: string;
  dir?: 'ltr' | 'rtl';
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 text-xs">
      <dt className="text-[#96754F]">{label}</dt>
      <dd
        className="text-left font-bold text-[#2D1B0E]"
        dir={dir}
      >
        {value}
      </dd>
    </div>
  );
}