import { useEffect, useMemo, useState, useRef, type ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import {
  Activity,
  ArrowUpLeft,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  DollarSign,
  GripVertical,
  LayoutGrid,
  List,
  MapPin,
  Users,
  X,
  Search,
  Filter,
  AlertTriangle,
  Download,
  ArrowRight,
  Undo2,
  Copy,
  Check,
  Command,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface ProjectsPageProps {
  userRole: UserRole;
}

/* ============================================================
   Types
   ============================================================ */
type ProjectStatus = 'planning' | 'in_progress' | 'completed';
type ProjectSector = 'housing' | 'health' | 'education' | 'infrastructure';
type RoiGrade = 'A' | 'B' | 'C';
type ViewMode = 'kanban' | 'list';
type SortKey = 'recent' | 'budget-desc' | 'budget-asc' | 'progress-desc' | 'progress-asc';

interface Project {
  id: string;
  name: string;
  location: string;
  sector: ProjectSector;
  status: ProjectStatus;
  budget: number;
  spent: number;
  progress: number;
  start_date: string;
  end_date: string;
  team: string[];
  description: string;
  roi_grade: RoiGrade;
}

/* ============================================================
   Constants
   ============================================================ */
const INITIAL_PROJECTS: Project[] = [
  {
    id: 'PRJ-001',
    name: 'إعادة بناء 200 وحدة سكنية',
    location: 'حمص - الوعر',
    sector: 'housing',
    status: 'in_progress',
    budget: 12500000,
    spent: 7750000,
    progress: 62,
    start_date: '2025-09-01',
    end_date: '2026-06-30',
    team: ['م. أحمد', 'م. سارة', 'م. خالد'],
    description: 'إعادة بناء 200 وحدة سكنية متضررة في حي الوعر.',
    roi_grade: 'A',
  },
  {
    id: 'PRJ-002',
    name: 'تأهيل مستشفى دوما',
    location: 'ريف دمشق - دوما',
    sector: 'health',
    status: 'in_progress',
    budget: 4800000,
    spent: 2160000,
    progress: 45,
    start_date: '2025-11-01',
    end_date: '2026-05-31',
    team: ['م. ليلى', 'م. عمر'],
    description: 'تأهيل المستشفى الوطني في دوما بعد الأضرار.',
    roi_grade: 'A',
  },
  {
    id: 'PRJ-003',
    name: 'فتح طريق حلب - دمشق',
    location: 'حلب',
    sector: 'infrastructure',
    status: 'completed',
    budget: 2100000,
    spent: 2100000,
    progress: 100,
    start_date: '2025-06-01',
    end_date: '2025-12-15',
    team: ['م. يوسف'],
    description: 'إعادة فتح الطريق الدولي بين حلب ودمشق.',
    roi_grade: 'B',
  },
  {
    id: 'PRJ-004',
    name: 'إعادة بناء مدرسة الجلوم',
    location: 'حلب - الجلوم',
    sector: 'education',
    status: 'planning',
    budget: 1200000,
    spent: 0,
    progress: 15,
    start_date: '2026-03-01',
    end_date: '2026-09-30',
    team: ['م. رنا'],
    description: 'إعادة بناء مدرسة الجلوم الابتدائية.',
    roi_grade: 'B',
  },
  {
    id: 'PRJ-005',
    name: 'ترميم شبكة مياه القدم',
    location: 'دمشق - القدم',
    sector: 'infrastructure',
    status: 'planning',
    budget: 850000,
    spent: 0,
    progress: 8,
    start_date: '2026-02-15',
    end_date: '2026-07-31',
    team: ['م. سامر'],
    description: 'ترميم شبكة المياه الرئيسية في حي القدم.',
    roi_grade: 'C',
  },
];

const COLUMNS: ProjectStatus[] = ['planning', 'in_progress', 'completed'];

const STATUS_INFO: Record<
  ProjectStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  planning: { label: 'تخطيط', bg: 'bg-[#8B5A8B]/10', text: 'text-[#8B5A8B]', dot: 'bg-[#8B5A8B]' },
  in_progress: { label: 'قيد التنفيذ', bg: 'bg-[#B87333]/15', text: 'text-[#8B4513]', dot: 'bg-[#B87333]' },
  completed: { label: 'مكتمل', bg: 'bg-[#6B7A4A]/15', text: 'text-[#6B7A4A]', dot: 'bg-[#6B7A4A]' },
};

const SECTOR_LABELS: Record<ProjectSector, string> = {
  housing: 'سكني',
  health: 'صحي',
  education: 'تعليمي',
  infrastructure: 'بنية تحتية',
};


const GRADE_STYLES: Record<RoiGrade, string> = {
  A: 'bg-[#6B7A4A]/15 text-[#6B7A4A] ring-[#6B7A4A]/30',
  B: 'bg-[#B87333]/15 text-[#8B4513] ring-[#B87333]/30',
  C: 'bg-[#96754F]/15 text-[#96754F] ring-[#96754F]/30',
};

const TEAM_COLORS = [
  'bg-gradient-to-br from-[#B87333] to-[#6B3A1F]',
  'bg-gradient-to-br from-[#4A6372] to-[#2D4A5C]',
  'bg-gradient-to-br from-[#6B7A4A] to-[#4D5938]',
  'bg-gradient-to-br from-[#8B5A8B] to-[#6B3A6B]',
];

const STORAGE_KEY = 'emaar:projects-state';

/* ============================================================
   Helpers
   ============================================================ */
const formatBudget = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount);

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('ar-SY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(d));

const isOverBudget = (p: Project) => p.spent > p.budget * 1.05;

const isDelayed = (p: Project) =>
  new Date(p.end_date) < new Date() && p.progress < 100;

/* ============================================================
   ProjectCardView
   ============================================================ */
function ProjectCardView({
  project,
  onOpen,
  dragHandle,
  compact = false,
}: {
  project: Project;
  onOpen?: () => void;
  dragHandle?: ReactNode;
  compact?: boolean;
}) {
  const overBudget = isOverBudget(project);
  const delayed = isDelayed(project);

  return (
    <article
      className={`group relative overflow-hidden rounded-2xl border bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
        overBudget
          ? 'border-red-300 hover:border-red-400'
          : 'border-[#E5D5BF] hover:border-[#B87333]'
      }`}
    >
      {overBudget && (
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-l from-red-500 to-orange-500" />
      )}

      <div className={`${compact ? 'p-3' : 'p-4'}`}>
        {/* Header */}
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-1.5">
            {dragHandle}
            <button type="button" onClick={onOpen} className="min-w-0 text-right">
              <span className="mb-0.5 block text-[9px] font-mono font-bold uppercase tracking-wider text-[#96754F]">
                {project.id}
              </span>
              <span className="block truncate text-sm font-extrabold leading-5 text-[#2D1B0E] transition-colors group-hover:text-[#6B3A1F]">
                {project.name}
              </span>
            </button>
          </div>
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ring-1 ${GRADE_STYLES[project.roi_grade]}`}
            title={`ROI ${project.roi_grade}`}
          >
            {project.roi_grade}
          </span>
        </div>

        {/* Meta + Progress */}
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1 text-[10px] text-[#6B4A2E]">
            <p className="flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0 text-[#96754F]" />
              <span className="truncate">{project.location}</span>
            </p>
            <p className="flex items-center gap-1">
              <BriefcaseBusiness className="h-3 w-3 shrink-0 text-[#96754F]" />
              {SECTOR_LABELS[project.sector]}
            </p>
            <p className="flex items-center gap-1 font-bold text-[#6B3A1F]">
              <DollarSign className="h-3 w-3 shrink-0 text-[#B87333]" />
              {formatBudget(project.budget)}
            </p>
          </div>
          <div
            className="h-[52px] w-[52px] shrink-0"
            aria-label={`نسبة الإنجاز ${project.progress}%`}
          >
            <CircularProgressbar
              value={project.progress}
              text={`${project.progress}%`}
              strokeWidth={10}
              styles={buildStyles({
                textSize: '22px',
                textColor: '#2D1B0E',
                pathColor:
                  project.progress === 100
                    ? '#6B7A4A'
                    : overBudget
                    ? '#B91C1C'
                    : '#B87333',
                trailColor: '#E5D5BF',
                pathTransitionDuration: 0.8,
              })}
            />
          </div>
        </div>

        {/* Alerts */}
        {(overBudget || delayed) && (
          <div className="mb-2 space-y-1">
            {overBudget && (
              <div className="flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-[9px] font-bold text-red-700">
                <AlertTriangle className="h-2.5 w-2.5" />
                تجاوز الميزانية
              </div>
            )}
            {delayed && (
              <div className="flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-800">
                <Clock3 className="h-2.5 w-2.5" />
                متأخر عن الجدول
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E5D5BF]/60 pt-2.5">
          <div className="flex -space-x-2 space-x-reverse" aria-label={project.team.join('، ')}>
            {project.team.slice(0, 3).map((member, idx) => (
              <span
                key={member}
                title={member}
                className={`grid h-6 w-6 place-items-center rounded-full border-2 border-white text-[9px] font-bold text-white ${TEAM_COLORS[idx % TEAM_COLORS.length]}`}
              >
                {member.replace('م. ', '').slice(0, 1)}
              </span>
            ))}
            {project.team.length > 3 && (
              <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-[#E5D5BF] text-[8px] font-bold text-[#6B3A1F]">
                +{project.team.length - 3}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onOpen}
            className="flex items-center gap-1 text-[10px] font-bold text-[#B87333] transition group-hover:gap-1.5 group-hover:text-[#6B3A1F]"
          >
            التفاصيل
            <ArrowRight className="h-3 w-3 rotate-180" />
          </button>
        </div>
      </div>
    </article>
  );
}

/* ============================================================
   DraggableProjectCard
   ============================================================ */
function DraggableProjectCard({
  project,
  onOpen,
}: {
  project: Project;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } =
    useDraggable({ id: project.id });

  const dragStyle = transform
    ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: dragStyle,
        opacity: isDragging ? 0.35 : 1,
        zIndex: isDragging ? 10 : undefined,
      }}
    >
      <ProjectCardView
        project={project}
        onOpen={onOpen}
        dragHandle={
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`اسحب ${project.name}`}
            className="mt-0.5 cursor-grab rounded p-0.5 text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F] active:cursor-grabbing"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        }
      />
    </div>
  );
}

/* ============================================================
   ProjectColumn
   ============================================================ */
function ProjectColumn({
  status,
  projects,
  onOpen,
}: {
  status: ProjectStatus;
  projects: Project[];
  onOpen: (project: Project) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const info = STATUS_INFO[status];

  return (
    <section
      ref={setNodeRef}
      className={`min-h-[320px] rounded-2xl border p-2.5 transition-colors duration-200 ${
        isOver ? 'border-[#B87333] bg-[#E8B67A]/10' : 'border-[#E5D5BF] bg-[#FAF3E8]/50'
      }`}
      aria-label={`مشاريع ${info.label}`}
    >
      <div className="mb-2.5 flex items-center justify-between rounded-xl bg-white px-2.5 py-2 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${info.dot}`} />
          <h2 className="text-xs font-extrabold text-[#2D1B0E]">{info.label}</h2>
        </div>
        <span
          className={`rounded-full ${info.bg} px-2 py-0.5 text-[10px] font-bold ${info.text}`}
        >
          {projects.length}
        </span>
      </div>
      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {projects.map((project) => (
            <motion.div
              key={project.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
            >
              <DraggableProjectCard project={project} onOpen={() => onOpen(project)} />
            </motion.div>
          ))}
        </AnimatePresence>
        {!projects.length && (
          <div
            className={`flex min-h-28 items-center justify-center rounded-xl border border-dashed text-[11px] transition-colors ${
              isOver
                ? 'border-[#B87333] bg-[#E8B67A]/15 text-[#6B3A1F]'
                : 'border-[#E5D5BF] text-[#96754F]'
            }`}
          >
            اسحب مشروعاً إلى هنا
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================
   ProjectDetailsDrawer
   ============================================================ */
function ProjectDetailsDrawer({
  project,
  userRole,
  onClose,
}: {
  project: Project;
  userRole: UserRole;
  onClose: () => void;
}) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const status = STATUS_INFO[project.status];
  const overBudget = isOverBudget(project);
  const budgetUsage = Math.min(100, Math.round((project.spent / project.budget) * 100));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-[#1A0F0A]/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.aside
        initial={{ x: shouldReduceMotion ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: shouldReduceMotion ? 0 : '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-drawer-title"
      >
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] px-6 pb-6 pt-6 text-white">
          <div className="pointer-events-none absolute -left-10 -top-16 h-48 w-48 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold tracking-widest text-[#E8B67A]">
                {project.id}
              </p>
              <h2 id="project-drawer-title" className="mt-1 text-lg font-extrabold leading-7">
                {project.name}
              </h2>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-white/70">
                <MapPin className="h-3 w-3" />
                {project.location}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative mt-4 flex flex-wrap items-center gap-2">
            <span className={`rounded-full ${status.bg} ${status.text} px-2.5 py-1 text-[10px] font-bold`}>
              {status.label}
            </span>
            <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black ring-1 ${GRADE_STYLES[project.roi_grade]}`}>
              {project.roi_grade}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/80">
              {SECTOR_LABELS[project.sector]}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 p-5">
          {/* Budget cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] p-3">
              <p className="text-[10px] text-[#96754F]">الميزانية المعتمدة</p>
              <p className="mt-1 text-base font-extrabold text-[#6B3A1F]">
                {formatBudget(project.budget)}
              </p>
            </div>
            <div
              className={`rounded-xl border p-3 ${
                overBudget
                  ? 'border-red-300 bg-red-50'
                  : 'border-[#E5D5BF] bg-[#FAF3E8]'
              }`}
            >
              <p className="text-[10px] text-[#96754F]">المصروف حتى الآن</p>
              <p
                className={`mt-1 text-base font-extrabold ${
                  overBudget ? 'text-red-600' : 'text-[#B87333]'
                }`}
              >
                {formatBudget(project.spent)}
              </p>
            </div>
          </div>

          {/* Progress */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#2D1B0E]">التقدم العام</h3>
              <span className="text-xs font-extrabold text-[#B87333]">{project.progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#E5D5BF]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${project.progress}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-l from-[#E8B67A] to-[#B87333]"
              />
            </div>
          </section>

          {/* Budget usage */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#2D1B0E]">استهلاك الميزانية</h3>
              <span
                className={`text-xs font-extrabold ${
                  overBudget ? 'text-red-600' : 'text-[#6B7A4A]'
                }`}
              >
                {budgetUsage}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#E5D5BF]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${budgetUsage}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className={`h-full rounded-full ${
                  overBudget
                    ? 'bg-gradient-to-l from-red-500 to-orange-500'
                    : 'bg-gradient-to-l from-[#6B7A4A] to-[#4D5938]'
                }`}
              />
            </div>
          </section>

          {/* Description */}
          <section>
            <h3 className="mb-1.5 text-xs font-bold text-[#2D1B0E]">نبذة</h3>
            <p className="text-xs leading-6 text-[#6B4A2E]">{project.description}</p>
          </section>

          {/* Timeline + Team */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E5D5BF] p-3">
              <h3 className="mb-2 flex items-center gap-1 text-xs font-bold text-[#2D1B0E]">
                <CalendarDays className="h-3.5 w-3.5 text-[#B87333]" />
                الجدول الزمني
              </h3>
              <p className="text-[10px] text-[#96754F]">البدء</p>
              <p className="mb-2 mt-0.5 text-[11px] font-bold text-[#2D1B0E]">
                {formatDate(project.start_date)}
              </p>
              <p className="text-[10px] text-[#96754F]">الانتهاء</p>
              <p className="mt-0.5 text-[11px] font-bold text-[#2D1B0E]">
                {formatDate(project.end_date)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5D5BF] p-3">
              <h3 className="mb-2 flex items-center gap-1 text-xs font-bold text-[#2D1B0E]">
                <Users className="h-3.5 w-3.5 text-[#B87333]" />
                الفريق ({project.team.length})
              </h3>
              <div className="space-y-1">
                {project.team.map((m) => (
                  <p
                    key={m}
                    className="rounded-md bg-[#FAF3E8] px-2 py-1 text-[10px] font-medium text-[#6B4A2E]"
                  >
                    {m}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        {userRole !== 'donor' && (
          <div className="border-t border-[#E5D5BF] bg-white p-4">
            <Link
              to={`/projects/${project.id}`}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg"
            >
              فتح صفحة المشروع الكاملة
              <ArrowUpLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </motion.aside>
    </motion.div>
  );
}

/* ============================================================
   Main
   ============================================================ */
export default function ProjectsPage({ userRole }: ProjectsPageProps) {

  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return INITIAL_PROJECTS;
  });

  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [filterStatus, setFilterStatus] = useState<'all' | ProjectStatus>('all');
  const [filterSector, setFilterSector] = useState<'all' | ProjectSector>('all');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('recent');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<{ id: string; from: ProjectStatus } | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [copied, setCopied] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  /* Persist */
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      /* ignore */
    }
  }, [projects]);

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

  /* KPIs */
  const kpis = useMemo(() => {
    const total = projects.length;
    const active = projects.filter((p) => p.status === 'in_progress').length;
    const completed = projects.filter((p) => p.status === 'completed').length;
    const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
    const totalSpent = projects.reduce((s, p) => s + p.spent, 0);
    const overCount = projects.filter(isOverBudget).length;
    const delayedCount = projects.filter(isDelayed).length;
    return { total, active, completed, totalBudget, totalSpent, overCount, delayedCount };
  }, [projects]);

  /* Filter + sort */
  const filteredProjects = useMemo(() => {
    let list = projects;

    if (filterStatus !== 'all') list = list.filter((p) => p.status === filterStatus);
    if (filterSector !== 'all') list = list.filter((p) => p.sector === filterSector);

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
      case 'budget-desc':
        sorted.sort((a, b) => b.budget - a.budget);
        break;
      case 'budget-asc':
        sorted.sort((a, b) => a.budget - b.budget);
        break;
      case 'progress-desc':
        sorted.sort((a, b) => b.progress - a.progress);
        break;
      case 'progress-asc':
        sorted.sort((a, b) => a.progress - b.progress);
        break;
      case 'recent':
      default:
        break;
    }
    return sorted;
  }, [projects, filterStatus, filterSector, query, sortKey]);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  /* Handlers */
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveProjectId(null);
    if (!over || !COLUMNS.includes(String(over.id) as ProjectStatus)) return;

    const nextStatus = String(over.id) as ProjectStatus;
    const project = projects.find((p) => p.id === String(active.id));
    if (!project || project.status === nextStatus) return;

    setLastAction({ id: project.id, from: project.status });
    setProjects((current) =>
      current.map((p) => (p.id === project.id ? { ...p, status: nextStatus } : p))
    );
  };

  const handleUndo = () => {
    if (!lastAction) return;
    setProjects((current) =>
      current.map((p) =>
        p.id === lastAction.id ? { ...p, status: lastAction.from } : p
      )
    );
    setLastAction(null);
  };

  const handleExport = () => {
    const headers = ['id', 'name', 'location', 'sector', 'status', 'budget', 'spent', 'progress', 'roi_grade'];
    const rows = projects.map((p) =>
      headers.map((h) => JSON.stringify((p as any)[h])).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `projects-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    const text = filteredProjects
      .map((p) => `${p.name} — ${STATUS_INFO[p.status].label} (${p.progress}%)`)
      .join('\n');
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const resetFilters = () => {
    setFilterStatus('all');
    setFilterSector('all');
    setQuery('');
  };

  const hasActiveFilters =
    filterStatus !== 'all' || filterSector !== 'all' || query.trim() !== '';

  /* ============================================================
     Render
     ============================================================ */
  return (
    <MainLayout userRole={userRole}>
      <motion.div
        dir="rtl"
        className="space-y-5 pb-8"
        variants={{
          hidden: { opacity: 0 },
          visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
        }}
        initial="hidden"
        animate="visible"
      >
        {/* ============ HERO ============ */}
        <motion.header
          variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] p-6 text-white shadow-xl sm:p-8"
        >
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-10 h-56 w-56 rounded-full bg-[#E8B67A]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-[#E8B67A]">
                <Activity className="h-3.5 w-3.5" />
                مركز إدارة المشاريع
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                كل مشروع يصنع فرقاً
              </h1>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                تابع التقدم، رتّب الأولويات، وحرّك المشاريع بسلاسة بين المراحل.
              </p>
            </div>
            <div className="flex gap-2">
              <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-center backdrop-blur">
                <p className="text-[10px] text-white/60">معروضة</p>
                <p className="mt-0.5 text-lg font-extrabold tabular-nums">
                  {filteredProjects.length}
                  <span className="mr-1 text-xs font-normal opacity-60">/ {projects.length}</span>
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-center backdrop-blur">
                <p className="text-[10px] text-white/60">إجمالي الميزانية</p>
                <p className="mt-0.5 text-lg font-extrabold">{formatBudget(kpis.totalBudget)}</p>
              </div>
            </div>
          </div>
        </motion.header>

        {/* ============ KPI CHIPS ============ */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KpiChip icon={Activity} label="قيد التنفيذ" value={String(kpis.active)} accent="#B87333" />
          <KpiChip icon={CheckCircle2} label="مكتملة" value={String(kpis.completed)} accent="#6B7A4A" />
          <KpiChip
            icon={AlertTriangle}
            label="تجاوز الميزانية"
            value={String(kpis.overCount)}
            accent="#B91C1C"
            trend={kpis.overCount > 0}
          />
          <KpiChip
            icon={Clock3}
            label="متأخرة"
            value={String(kpis.delayedCount)}
            accent="#D97706"
            trend={kpis.delayedCount > 0}
          />
        </motion.section>

        {/* ============ TOOLBAR ============ */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#96754F]" />
              <input
                aria-label="ابحث باسم المشروع، الموقع، أو المعرّف"
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم المشروع، الموقع، أو المعرّف..."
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
                  {(filterStatus !== 'all' ? 1 : 0) + (filterSector !== 'all' ? 1 : 0)}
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
              <option value="recent">الأحدث</option>
              <option value="budget-desc">الميزانية ↓</option>
              <option value="budget-asc">الميزانية ↑</option>
              <option value="progress-desc">التقدم ↓</option>
              <option value="progress-asc">التقدم ↑</option>
            </select>

            {/* Copy */}
            <button
              onClick={handleCopy}
              className="grid h-10 w-10 place-items-center rounded-lg border border-[#E5D5BF] bg-white text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
              title={copied ? 'تم النسخ' : 'نسخ القائمة'}
              aria-label="نسخ"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#6B7A4A]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>

            {/* Export */}
            <button
              onClick={handleExport}
              className="grid h-10 w-10 place-items-center rounded-lg border border-[#E5D5BF] bg-white text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
              title="تصدير CSV"
              aria-label="تصدير"
            >
              <Download className="h-3.5 w-3.5" />
            </button>

            {/* Undo */}
            {lastAction && (
              <button
                onClick={handleUndo}
                className="flex h-10 items-center gap-1 rounded-lg bg-amber-50 px-2.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100"
                title="تراجع عن آخر حركة"
              >
                <Undo2 className="h-3 w-3" />
                تراجع
              </button>
            )}

            {/* View switcher */}
            <div className="flex items-center gap-0.5 rounded-lg border border-[#E5D5BF] bg-white p-0.5">
              {[
                { id: 'kanban' as const, icon: LayoutGrid, label: 'لوحة' },
                { id: 'list' as const, icon: List, label: 'قائمة' },
              ].map((v) => {
                const Icon = v.icon;
                const active = viewMode === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setViewMode(v.id)}
                    className={`grid h-8 w-8 place-items-center rounded-md transition ${
                      active ? 'bg-[#6B3A1F] text-white shadow-sm' : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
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
                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#E5D5BF] pt-2.5">
                  <span className="text-[10px] font-bold text-[#96754F]">الحالة:</span>
                  {(['all', ...COLUMNS] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setFilterStatus(s as any)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                        filterStatus === s
                          ? 'border-[#B87333] bg-[#B87333] text-white'
                          : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40'
                      }`}
                    >
                      {s === 'all' ? 'الكل' : STATUS_INFO[s as ProjectStatus].label}
                    </button>
                  ))}
                  <span className="mx-1 h-3 w-px bg-[#E5D5BF]" />
                  <span className="text-[10px] font-bold text-[#96754F]">القطاع:</span>
                  {(['all', ...Object.keys(SECTOR_LABELS)] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setFilterSector(s as any)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                        filterSector === s
                          ? 'border-[#6B3A1F] bg-[#6B3A1F] text-white'
                          : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#6B3A1F]/40'
                      }`}
                    >
                      {s === 'all' ? 'الكل' : SECTOR_LABELS[s as ProjectSector]}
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

        {/* ============ RESULTS ============ */}
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'kanban' ? (
            <motion.div
              key="kanban"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={(e) => setActiveProjectId(String(e.active.id))}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveProjectId(null)}
              >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {COLUMNS.map((status) => (
                    <ProjectColumn
                      key={status}
                      status={status}
                      projects={filteredProjects.filter((p) => p.status === status)}
                      onOpen={setSelectedProject}
                    />
                  ))}
                </div>
                <DragOverlay>
                  {activeProject ? (
                    <div className="w-[min(320px,85vw)] rotate-1 opacity-95 shadow-2xl">
                      <ProjectCardView project={activeProject} />
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px] text-right">
                    <thead className="bg-[#FAF3E8]">
                      <tr>
                        {['المشروع', 'الموقع', 'القطاع', 'الميزانية', 'التقدم', 'الحالة', 'ROI', ''].map(
                          (h) => (
                            <th key={h || 'action'} className="px-3 py-3 text-[10px] font-bold text-[#96754F]">
                              {h}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence initial={false}>
                        {filteredProjects.map((p) => {
                          const status = STATUS_INFO[p.status];
                          const over = isOverBudget(p);
                          return (
                            <motion.tr
                              key={p.id}
                              layout
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="group cursor-pointer border-t border-[#E5D5BF]/60 transition hover:bg-[#FAF3E8]/60"
                              onClick={() => setSelectedProject(p)}
                            >
                              <td className="px-3 py-2.5">
                                <p className="text-xs font-bold text-[#2D1B0E] group-hover:text-[#6B3A1F]">
                                  {p.name}
                                </p>
                                <p className="mt-0.5 font-mono text-[10px] text-[#96754F]">{p.id}</p>
                              </td>
                              <td className="px-3 py-2.5 text-[11px] text-[#6B4A2E]">{p.location}</td>
                              <td className="px-3 py-2.5 text-[11px] text-[#6B4A2E]">
                                {SECTOR_LABELS[p.sector]}
                              </td>
                              <td className="px-3 py-2.5">
                                <p className="text-[11px] font-bold text-[#6B3A1F]">
                                  {formatBudget(p.budget)}
                                </p>
                                {over && (
                                  <p className="mt-0.5 text-[9px] font-bold text-red-600">
                                    +{Math.round(((p.spent - p.budget) / p.budget) * 100)}%
                                  </p>
                                )}
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E5D5BF]">
                                    <div
                                      className={`h-full rounded-full ${
                                        over ? 'bg-red-500' : 'bg-[#B87333]'
                                      }`}
                                      style={{ width: `${p.progress}%` }}
                                    />
                                  </div>
                                  <span className="text-[10px] font-bold text-[#6B4A2E]">
                                    {p.progress}%
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full ${status.bg} ${status.text} px-2 py-0.5 text-[10px] font-bold`}
                                >
                                  <span className={`h-1 w-1 rounded-full ${status.dot}`} />
                                  {status.label}
                                </span>
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`inline-grid h-6 w-6 place-items-center rounded-full text-[9px] font-black ring-1 ${GRADE_STYLES[p.roi_grade]}`}
                                >
                                  {p.roi_grade}
                                </span>
                              </td>
                              <td className="px-3 py-2.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedProject(p);
                                  }}
                                  className="rounded-md px-2 py-1 text-[10px] font-bold text-[#B87333] transition hover:bg-[#FAF3E8]"
                                >
                                  عرض
                                </button>
                              </td>
                            </motion.tr>
                          );
                        })}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>
                {!filteredProjects.length && (
                  <div className="p-12 text-center">
                    <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-[#FAF3E8] text-[#96754F]">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-[#2D1B0E]">لا توجد مشاريع</p>
                    <p className="mt-1 text-xs text-[#96754F]">
                      {hasActiveFilters ? 'جرّب مسح الفلاتر' : 'ابدأ بإضافة مشروع جديد'}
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
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ============ FOOTER HINT ============ */}
        <div className="flex items-center justify-center gap-2 text-[10px] text-[#96754F]">
          <Clock3 className="h-3 w-3" />
          اسحب بطاقة من مقبضها لتحديث حالة المشروع
          <CheckCircle2 className="mr-1 h-3 w-3 text-[#6B7A4A]" />
        </div>
      </motion.div>

      {/* ============ DRAWER ============ */}
      <AnimatePresence>
        {selectedProject && (
          <ProjectDetailsDrawer
            project={selectedProject}
            userRole={userRole}
            onClose={() => setSelectedProject(null)}
          />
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
  trend,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  accent: string;
  trend?: boolean;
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
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {trend && <div className="absolute inset-x-0 bottom-0 h-0.5" style={{ background: accent }} />}
    </div>
  );
}