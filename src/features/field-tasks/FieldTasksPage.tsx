import { useMemo, useState } from 'react';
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
} from 'lucide-react';
import { Link } from 'react-router-dom';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import type { UserRole } from '../../types/user.types';

interface FieldTasksPageProps {
  userRole: UserRole;
}

type TaskStatus = 'pending' | 'in_progress' | 'completed';
type TaskPriority = 'high' | 'medium' | 'low';
type StatusFilter = 'all' | TaskStatus;

interface FieldTask {
  id: string;
  assessment_id: string;
  location: string;
  coordinates: { lat: number; lng: number };
  reason: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  assigned_to: string;
  created_at: string;
}

const mockTasks: FieldTask[] = [
  { id: 'FT-001', assessment_id: '5521', location: 'حي الجلوم - حلب', coordinates: { lat: 36.21, lng: 37.14 }, reason: 'درجة الثقة منخفضة (52%)', priority: 'high', status: 'pending', due_date: '2026-02-15', assigned_to: 'فريق حلب', created_at: '2026-02-10' },
  { id: 'FT-002', assessment_id: '5522', location: 'حي القدم - دمشق', coordinates: { lat: 33.5, lng: 36.3 }, reason: 'تنازع بين الأصناف', priority: 'medium', status: 'in_progress', due_date: '2026-02-14', assigned_to: 'فريق دمشق', created_at: '2026-02-09' },
  { id: 'FT-003', assessment_id: '5523', location: 'حي الوعر - حمص', coordinates: { lat: 34.7, lng: 36.7 }, reason: 'شك يدوي من المهندس', priority: 'low', status: 'completed', due_date: '2026-02-10', assigned_to: 'فريق حمص', created_at: '2026-02-05' },
];

const priorityClasses: Record<TaskPriority, string> = {
  high: 'border-rose-200 bg-rose-50 text-rose-700',
  medium: 'border-amber-200 bg-amber-50 text-amber-700',
  low: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

const priorityLabels: Record<TaskPriority, string> = {
  high: 'عاجلة',
  medium: 'متوسطة',
  low: 'عادية',
};

const statusClasses: Record<TaskStatus, string> = {
  pending: 'bg-slate-100 text-slate-600',
  in_progress: 'bg-blue-50 text-blue-700',
  completed: 'bg-emerald-50 text-emerald-700',
};

const statusLabels: Record<TaskStatus, string> = {
  pending: 'بانتظار التنفيذ',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتملة',
};

const statusFilters: { key: StatusFilter; label: string; icon: typeof ClipboardList }[] = [
  { key: 'all', label: 'الكل', icon: ClipboardList },
  { key: 'pending', label: 'بانتظار التنفيذ', icon: Clock3 },
  { key: 'in_progress', label: 'قيد التنفيذ', icon: ShieldAlert },
  { key: 'completed', label: 'مكتملة', icon: CheckCircle2 },
];

export default function FieldTasksPage({ userRole }: FieldTasksPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [selectedTask, setSelectedTask] = useState<FieldTask | null>(null);

  const filteredTasks = useMemo(
    () => mockTasks.filter((task) => filter === 'all' || task.status === filter),
    [filter],
  );
  const counts = useMemo(
    () => ({
      all: mockTasks.length,
      pending: mockTasks.filter((task) => task.status === 'pending').length,
      in_progress: mockTasks.filter((task) => task.status === 'in_progress').length,
      completed: mockTasks.filter((task) => task.status === 'completed').length,
    }),
    [],
  );

  return (
    <MainLayout userRole={userRole}>
      <motion.main
        dir="rtl"
        className="space-y-6 pb-8"
        initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.35 }}
      >
        <header className="relative overflow-hidden rounded-[26px] bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#7B5B4A] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
          <div className="pointer-events-none absolute -left-12 -top-20 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-amber-100">
                <Navigation className="h-4 w-4" />
                التحقق على أرض الواقع
              </span>
              <h1 className="dashboard-heading text-3xl font-extrabold tracking-tight sm:text-4xl">المهام الميدانية</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                تابع مهام التحقق، واعرف مواقعها وأسباب إحالتها، ثم افتح تفاصيل كل مهمة عند الحاجة.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur">
              <p className="text-[10px] font-semibold text-white/60">إجمالي المهام</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{counts.all}</p>
            </div>
          </div>
        </header>

        <section aria-label="تصفية المهام حسب الحالة" className="overflow-x-auto">
          <div role="tablist" aria-label="حالة المهمة" className="inline-flex min-w-max gap-1 rounded-2xl border border-[#F5EFE7] bg-white p-1.5 shadow-sm">
            {statusFilters.map(({ key, label, icon: Icon }) => {
              const isSelected = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFilter(key)}
                  className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${
                    isSelected ? 'text-white' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="field-task-status-tab"
                      className="absolute inset-0 rounded-xl bg-gradient-to-l from-[#3E2A20] to-[#3E2A20]"
                      transition={{ type: 'spring', stiffness: 350, damping: 32 }}
                    />
                  )}
                  <Icon className={`relative z-10 h-4 w-4 ${isSelected ? 'text-amber-200' : ''}`} />
                  <span className="relative z-10">{label}</span>
                  <span className={`relative z-10 min-w-5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    isSelected ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {counts[key]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <motion.section
          layout
          aria-label="قائمة المهام"
          className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filteredTasks.map((task, index) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.97 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.25, delay: shouldReduceMotion ? 0 : index * 0.045 }}
                whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                className="h-full"
              >
                <Card className="flex h-full flex-col !rounded-[22px] !border-[#F5EFE7] !p-5 shadow-sm transition-shadow duration-200 hover:shadow-lg hover:shadow-slate-900/[0.07] sm:!p-6">
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#FAF6F0] text-[#3E2A20]">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-wide text-slate-400">{task.id} · تقييم {task.assessment_id}</p>
                        <h2 className="mt-1 truncate text-base font-extrabold text-[#3E2A20]">{task.location}</h2>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-extrabold ${priorityClasses[task.priority]}`}>
                      {priorityLabels[task.priority]}
                    </span>
                  </div>

                  <div className="mb-4 rounded-2xl bg-[#FAF6F0] p-3.5">
                    <p className="mb-1 text-[10px] font-bold text-slate-400">سبب التحقق</p>
                    <p className="text-sm font-semibold leading-6 text-slate-700">{task.reason}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold ${statusClasses[task.status]}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        task.status === 'pending' ? 'bg-slate-400' : task.status === 'in_progress' ? 'bg-blue-500' : 'bg-emerald-500'
                      }`} />
                      {statusLabels[task.status]}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                      الاستحقاق: {task.due_date}
                    </span>
                  </div>

                  <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedTask(task)}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#3E2A20] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#3E2A20] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    >
                      تفاصيل المهمة
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${task.coordinates.lat},${task.coordinates.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    >
                      <MapPin className="h-4 w-4" />
                      عرض على الخريطة
                    </a>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.section>

        {filteredTasks.length === 0 && (
          <Card className="!rounded-[22px] py-14 text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-700">لا توجد مهام في هذه الفئة</h2>
            <p className="mt-1 text-sm text-slate-400">ستظهر المهام هنا عند توفرها.</p>
          </Card>
        )}
      </motion.main>

      <AnimatePresence>
        {selectedTask && (
          <TaskDetailsDrawer
            key={selectedTask.id}
            task={selectedTask}
            reduceMotion={shouldReduceMotion}
            onClose={() => setSelectedTask(null)}
          />
        )}
      </AnimatePresence>
    </MainLayout>
  );
}

function TaskDetailsDrawer({
  task,
  reduceMotion,
  onClose,
}: {
  task: FieldTask;
  reduceMotion: boolean;
  onClose: () => void;
}) {
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${task.coordinates.lat},${task.coordinates.lng}`;

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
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
        transition={{ type: reduceMotion ? 'tween' : 'spring', damping: 28, stiffness: 260 }}
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] px-2.5 py-1 text-[10px] font-bold text-[#3E2A20]">
              <ClipboardList className="h-3.5 w-3.5" />
              {task.id} · تقييم {task.assessment_id}
            </span>
            <h2 id="field-task-drawer-title" className="text-xl font-extrabold text-[#3E2A20]">تفاصيل المهمة</h2>
            <p className="mt-1 text-sm text-slate-500">{task.location}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full border px-3 py-1.5 text-xs font-bold ${priorityClasses[task.priority]}`}>
              أولوية {priorityLabels[task.priority]}
            </span>
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusClasses[task.status]}`}>
              {statusLabels[task.status]}
            </span>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-[#FAF6F0] p-4">
            <p className="text-xs font-bold text-slate-400">سبب الإحالة للتحقق</p>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-700">{task.reason}</p>
          </div>

          <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-100 px-4">
            <DetailRow label="الفريق المكلّف" value={task.assigned_to} />
            <DetailRow label="رقم التقييم" value={task.assessment_id} />
            <DetailRow label="تاريخ الإنشاء" value={task.created_at} />
            <DetailRow label="الموعد النهائي" value={task.due_date} />
            <DetailRow label="خط العرض" value={String(task.coordinates.lat)} />
            <DetailRow label="خط الطول" value={String(task.coordinates.lng)} />
          </dl>

          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
          >
            <MapPin className="h-4 w-4" />
            عرض الموقع على الخريطة
          </a>
        </div>

        <div className="flex gap-3 border-t border-slate-100 p-5">
          <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-600 transition hover:bg-slate-50">
            إغلاق
          </button>
          <Link
            to={`/field-tasks/${task.id}`}
            onClick={onClose}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 px-4 text-sm font-extrabold text-slate-950 shadow-md shadow-amber-700/10 transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            فتح نموذج التحقق
            <ArrowDownLeft className="h-4 w-4" />
          </Link>
        </div>
      </motion.aside>
    </motion.div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-left font-bold text-slate-700" dir="ltr">{value}</dd>
    </div>
  );
}
