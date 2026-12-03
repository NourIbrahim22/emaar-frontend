import { useEffect, useMemo, useState, type ReactNode } from 'react';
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
  ChevronDown,
  Clock3,
  DollarSign,
  GripVertical,
  LayoutGrid,
  List,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface ProjectsPageProps {
  userRole: UserRole;
}

type ProjectStatus = 'planning' | 'in_progress' | 'completed';
type ProjectSector = 'housing' | 'health' | 'education' | 'infrastructure';
type RoiGrade = 'A' | 'B' | 'C';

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

const initialProjects: Project[] = [
  { id: 'PRJ-001', name: 'إعادة بناء 200 وحدة سكنية', location: 'حمص - الوعر', sector: 'housing', status: 'in_progress', budget: 12500000, spent: 7750000, progress: 62, start_date: '2025-09-01', end_date: '2026-06-30', team: ['م. أحمد', 'م. سارة', 'م. خالد'], description: 'إعادة بناء 200 وحدة سكنية متضررة في حي الوعر.', roi_grade: 'A' },
  { id: 'PRJ-002', name: 'تأهيل مستشفى دوما', location: 'ريف دمشق - دوما', sector: 'health', status: 'in_progress', budget: 4800000, spent: 2160000, progress: 45, start_date: '2025-11-01', end_date: '2026-05-31', team: ['م. ليلى', 'م. عمر'], description: 'تأهيل المستشفى الوطني في دوما بعد الأضرار.', roi_grade: 'A' },
  { id: 'PRJ-003', name: 'فتح طريق حلب - دمشق', location: 'حلب', sector: 'infrastructure', status: 'completed', budget: 2100000, spent: 2100000, progress: 100, start_date: '2025-06-01', end_date: '2025-12-15', team: ['م. يوسف'], description: 'إعادة فتح الطريق الدولي بين حلب ودمشق.', roi_grade: 'B' },
  { id: 'PRJ-004', name: 'إعادة بناء مدرسة الجلوم', location: 'حلب - الجلوم', sector: 'education', status: 'planning', budget: 1200000, spent: 0, progress: 15, start_date: '2026-03-01', end_date: '2026-09-30', team: ['م. رنا'], description: 'إعادة بناء مدرسة الجلوم الابتدائية.', roi_grade: 'B' },
  { id: 'PRJ-005', name: 'ترميم شبكة مياه القدم', location: 'دمشق - القدم', sector: 'infrastructure', status: 'planning', budget: 850000, spent: 0, progress: 8, start_date: '2026-02-15', end_date: '2026-07-31', team: ['م. سامر'], description: 'ترميم شبكة المياه الرئيسية في حي القدم.', roi_grade: 'C' },
];

const columns: ProjectStatus[] = ['planning', 'in_progress', 'completed'];

const statusInfo: Record<ProjectStatus, { label: string; tone: string; dot: string }> = {
  planning: { label: 'تخطيط', tone: 'bg-violet-50 text-violet-700 border-violet-200', dot: 'bg-violet-500' },
  in_progress: { label: 'قيد التنفيذ', tone: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  completed: { label: 'مكتمل', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
};

const sectorLabels: Record<ProjectSector, string> = {
  housing: 'سكني',
  health: 'صحي',
  education: 'تعليمي',
  infrastructure: 'بنية تحتية',
};

const gradeStyles: Record<RoiGrade, string> = {
  A: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  B: 'bg-amber-100 text-amber-700 ring-amber-200',
  C: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const formatBudget = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(amount);

function ProjectCardView({ project, onOpen, dragHandle }: {
  project: Project;
  onOpen?: () => void;
  dragHandle?: ReactNode;
}) {
  return (
    <article className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-200 hover:shadow-[0_14px_35px_-20px_rgba(27,42,74,0.35)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {dragHandle}
          <button type="button" onClick={onOpen} className="text-right">
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{project.id}</span>
            <span className="block font-bold leading-6 text-slate-800 transition-colors group-hover:text-[#5C4033]">{project.name}</span>
          </button>
        </div>
        <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black ring-1 ${gradeStyles[project.roi_grade]}`} title={`درجة العائد ${project.roi_grade}`}>
          {project.roi_grade}
        </span>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="space-y-2 text-xs text-slate-500">
          <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400" />{project.location}</p>
          <p className="flex items-center gap-1.5"><BriefcaseBusiness className="h-3.5 w-3.5 text-slate-400" />{sectorLabels[project.sector]}</p>
          <p className="flex items-center gap-1.5 font-semibold text-slate-700"><DollarSign className="h-3.5 w-3.5 text-amber-500" />{formatBudget(project.budget)}</p>
        </div>
        <div className="h-[58px] w-[58px] shrink-0" aria-label={`نسبة الإنجاز ${project.progress}%`}>
          <CircularProgressbar
            value={project.progress}
            text={`${project.progress}%`}
            strokeWidth={10}
            styles={buildStyles({
              textSize: '24px',
              textColor: '#3E2A20',
              pathColor: project.progress === 100 ? '#7A8B5A' : '#B5654A',
              trailColor: '#FAF6F0',
              pathTransitionDuration: 0.8,
            })}
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex -space-x-2 space-x-reverse" aria-label={`فريق العمل: ${project.team.join('، ')}`}>
          {project.team.slice(0, 3).map((member, index) => (
            <span key={member} title={member} className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[9px] font-bold text-white ${['bg-[#5C4033]', 'bg-indigo-500', 'bg-teal-600'][index % 3]}`}>
              {member.replace('م. ', '').slice(0, 1)}
            </span>
          ))}
          <span className="mr-2 self-center text-[10px] text-slate-400">{project.team.length} أعضاء</span>
        </div>
        <button type="button" onClick={onOpen} className="text-xs font-bold text-amber-600 transition-colors hover:text-amber-700">
          التفاصيل <span aria-hidden="true">←</span>
        </button>
      </div>
    </article>
  );
}

function DraggableProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({ id: project.id });
  const dragStyle = transform
    ? `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scaleX}, ${transform.scaleY})`
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: dragStyle, opacity: isDragging ? 0.35 : 1, zIndex: isDragging ? 10 : undefined }}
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
            aria-label={`اسحب ${project.name} لتغيير الحالة`}
            className="mt-1 cursor-grab rounded-lg p-1 text-slate-300 transition hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        }
      />
    </div>
  );
}

function ProjectColumn({ status, projects, onOpen }: {
  status: ProjectStatus;
  projects: Project[];
  onOpen: (project: Project) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const info = statusInfo[status];

  return (
    <section
      ref={setNodeRef}
      className={`min-h-[320px] rounded-2xl border p-3 transition-colors duration-200 ${isOver ? 'border-amber-400 bg-amber-50/60' : 'border-slate-200 bg-slate-50/70'}`}
      aria-label={`مشاريع ${info.label}`}
    >
      <div className="mb-3 flex items-center justify-between rounded-xl bg-white px-3 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${info.dot}`} />
          <h2 className="text-sm font-extrabold text-slate-800">{info.label}</h2>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${info.tone}`}>{projects.length}</span>
      </div>
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {projects.map((project) => (
            <motion.div key={project.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}>
              <DraggableProjectCard project={project} onOpen={() => onOpen(project)} />
            </motion.div>
          ))}
        </AnimatePresence>
        {!projects.length && (
          <div className={`flex min-h-32 items-center justify-center rounded-xl border border-dashed text-xs transition-colors ${isOver ? 'border-amber-400 text-amber-700' : 'border-slate-300 text-slate-400'}`}>
            اسحب المشروع إلى هنا
          </div>
        )}
      </div>
    </section>
  );
}

function ProjectDetailsDrawer({ project, onClose }: { project: Project; onClose: () => void }) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-slate-950/40 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-drawer-title"
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#5C4033] to-[#3E2A20] px-7 pb-8 pt-7 text-white">
          <div className="absolute -left-12 -top-20 h-56 w-56 rounded-full bg-amber-400/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="mb-3 text-xs font-bold tracking-widest text-amber-300">{project.id}</p>
              <h2 id="project-drawer-title" className="text-2xl font-black leading-relaxed">{project.name}</h2>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-200"><MapPin className="h-4 w-4" />{project.location}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق التفاصيل" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-6 flex items-center gap-2">
            <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusInfo[project.status].tone}`}>{statusInfo[project.status].label}</span>
            <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-black ring-1 ${gradeStyles[project.roi_grade]}`}>ROI {project.roi_grade}</span>
          </div>
        </div>

        <div className="flex-1 space-y-6 p-6 sm:p-7">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">الميزانية المعتمدة</p>
              <p className="mt-2 text-lg font-black text-[#5C4033]">{formatBudget(project.budget)}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">المصروف حتى الآن</p>
              <p className="mt-2 text-lg font-black text-amber-600">{formatBudget(project.spent)}</p>
            </div>
          </div>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">التقدم العام</h3>
              <span className="text-sm font-black text-amber-600">{project.progress}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <motion.div initial={{ width: 0 }} animate={{ width: `${project.progress}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} className="h-full rounded-full bg-gradient-to-l from-amber-400 to-orange-500" />
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-bold text-slate-800">نبذة عن المشروع</h3>
            <p className="text-sm leading-7 text-slate-600">{project.description}</p>
          </section>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><CalendarDays className="h-4 w-4 text-amber-500" />الجدول الزمني</h3>
              <p className="text-xs text-slate-500">تاريخ البدء</p>
              <p className="mb-3 mt-1 text-sm font-semibold text-slate-700">{project.start_date}</p>
              <p className="text-xs text-slate-500">تاريخ الانتهاء المتوقع</p>
              <p className="mt-1 text-sm font-semibold text-slate-700">{project.end_date}</p>
            </div>
            <div className="rounded-2xl border border-slate-100 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><Users className="h-4 w-4 text-amber-500" />فريق المشروع</h3>
              <div className="space-y-2">
                {project.team.map((member) => <p key={member} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{member}</p>)}
              </div>
            </div>
          </div>

          <Link to={`/projects/${project.id}`} className="flex items-center justify-center gap-2 rounded-xl bg-[#5C4033] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#3E2A20]">
            فتح صفحة المشروع الكاملة <ArrowUpLeft className="h-4 w-4" />
          </Link>
        </div>
      </motion.aside>
    </motion.div>
  );
}

export default function ProjectsPage({ userRole }: ProjectsPageProps) {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [filterStatus, setFilterStatus] = useState<'all' | ProjectStatus>('all');
  const [filterSector, setFilterSector] = useState<'all' | ProjectSector>('all');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const filteredProjects = useMemo(() => projects.filter((project) =>
    (filterStatus === 'all' || project.status === filterStatus)
    && (filterSector === 'all' || project.sector === filterSector)
  ), [filterSector, filterStatus, projects]);
  const activeProject = projects.find((project) => project.id === activeProjectId) ?? null;
  const totalBudget = projects.reduce((total, project) => total + project.budget, 0);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveProjectId(null);
    if (!over || !columns.includes(String(over.id) as ProjectStatus)) return;

    const nextStatus = String(over.id) as ProjectStatus;
    setProjects((current) => current.map((project) =>
      project.id === String(active.id) ? { ...project, status: nextStatus } : project
    ));
  };

  return (
    <MainLayout userRole={userRole}>
      <div dir="rtl" className="space-y-6 pb-8">
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#7B5B4A] p-6 text-white shadow-xl shadow-[#5C4033]/10 sm:p-8"
        >
          <div className="absolute -left-10 -top-24 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-blue-300/10 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-300"><Activity className="h-4 w-4" />مركز إدارة المشاريع</p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">كل مشروع يصنع فرقاً</h1>
              <p className="mt-2 text-sm text-slate-300">تابع التقدم، رتّب الأولويات، وحرّك المشاريع بسلاسة بين المراحل.</p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="text-xs text-slate-300">المشاريع المعروضة</p>
                <p className="mt-1 text-2xl font-black">{filteredProjects.length}<span className="mr-1 text-sm font-medium text-slate-300">/ {projects.length}</span></p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="text-xs text-slate-300">إجمالي الميزانية</p>
                <p className="mt-1 text-2xl font-black">{formatBudget(totalBudget)}</p>
              </div>
            </div>
          </div>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
          aria-label="تصفية المشاريع وخيارات العرض"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative">
              <span className="sr-only">تصفية حسب الحالة</span>
              <select value={filterStatus} onChange={(event) => setFilterStatus(event.target.value as 'all' | ProjectStatus)} className="h-11 min-w-44 appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pe-4 ps-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-amber-400 focus:ring-4 focus:ring-amber-100">
                <option value="all">كل الحالات</option>
                {columns.map((status) => <option key={status} value={status}>{statusInfo[status].label}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </label>
            <label className="relative">
              <span className="sr-only">تصفية حسب القطاع</span>
              <select value={filterSector} onChange={(event) => setFilterSector(event.target.value as 'all' | ProjectSector)} className="h-11 min-w-44 appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pe-4 ps-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-amber-400 focus:ring-4 focus:ring-amber-100">
                <option value="all">كل القطاعات</option>
                {Object.entries(sectorLabels).map(([sector, label]) => <option key={sector} value={sector}>{label}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs font-medium text-slate-400">{filteredProjects.length} مشروع</span>
            <div className="flex rounded-xl bg-slate-100 p-1" role="group" aria-label="طريقة عرض المشاريع">
              <button type="button" onClick={() => setViewMode('kanban')} aria-pressed={viewMode === 'kanban'} className={`relative flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${viewMode === 'kanban' ? 'text-white' : 'text-slate-500 hover:text-slate-800'}`}>
                {viewMode === 'kanban' && <motion.span layoutId="project-view-toggle" className="absolute inset-0 rounded-lg bg-[#5C4033]" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
                <LayoutGrid className="relative z-10 h-4 w-4" /><span className="relative z-10">لوحة</span>
              </button>
              <button type="button" onClick={() => setViewMode('list')} aria-pressed={viewMode === 'list'} className={`relative flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${viewMode === 'list' ? 'text-white' : 'text-slate-500 hover:text-slate-800'}`}>
                {viewMode === 'list' && <motion.span layoutId="project-view-toggle" className="absolute inset-0 rounded-lg bg-[#5C4033]" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
                <List className="relative z-10 h-4 w-4" /><span className="relative z-10">قائمة</span>
              </button>
            </div>
          </div>
        </motion.section>

        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'kanban' ? (
            <motion.div key="kanban" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={(event) => setActiveProjectId(String(event.active.id))}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveProjectId(null)}
              >
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  {columns.map((status) => (
                    <ProjectColumn key={status} status={status} projects={filteredProjects.filter((project) => project.status === status)} onOpen={setSelectedProject} />
                  ))}
                </div>
                <DragOverlay>
                  {activeProject ? <div className="w-[min(340px,85vw)] rotate-1 opacity-95 shadow-2xl"><ProjectCardView project={activeProject} /></div> : null}
                </DragOverlay>
              </DndContext>
            </motion.div>
          ) : (
            <motion.div key="list" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-sm">
                    <thead className="bg-slate-50">
                      <tr className="border-b border-slate-200">
                        {['المشروع', 'الموقع', 'القطاع', 'الميزانية', 'التقدم', 'الحالة', 'ROI', ''].map((heading) => (
                          <th key={heading || 'action'} className="px-4 py-4 text-right text-xs font-bold text-slate-500">{heading}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence initial={false}>
                        {filteredProjects.map((project) => (
                          <motion.tr key={project.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="border-b border-slate-100 transition-colors hover:bg-amber-50/30">
                            <td className="px-4 py-4">
                              <button type="button" onClick={() => setSelectedProject(project)} className="text-right">
                                <span className="block font-bold text-slate-800">{project.name}</span>
                                <span className="mt-1 block text-[10px] font-semibold text-slate-400">{project.id}</span>
                              </button>
                            </td>
                            <td className="px-4 py-4 text-slate-600">{project.location}</td>
                            <td className="px-4 py-4 text-slate-600">{sectorLabels[project.sector]}</td>
                            <td className="px-4 py-4 font-bold text-slate-700">{formatBudget(project.budget)}</td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                                  <motion.div initial={{ width: 0 }} animate={{ width: `${project.progress}%` }} className="h-full rounded-full bg-amber-500" />
                                </div>
                                <span className="text-xs font-semibold text-slate-500">{project.progress}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${statusInfo[project.status].tone}`}>{statusInfo[project.status].label}</span></td>
                            <td className="px-4 py-4"><span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-black ring-1 ${gradeStyles[project.roi_grade]}`}>{project.roi_grade}</span></td>
                            <td className="px-4 py-4">
                              <button type="button" onClick={() => setSelectedProject(project)} className="rounded-lg px-3 py-2 text-xs font-bold text-amber-700 transition hover:bg-amber-50">عرض التفاصيل</button>
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>
                {!filteredProjects.length && <p className="px-6 py-12 text-center text-sm text-slate-500">لا توجد مشاريع تطابق خيارات التصفية.</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <Clock3 className="h-3.5 w-3.5" /> اسحب بطاقة من مقبضها لتحديث حالة المشروع
          <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-emerald-500" />
        </div>
      </div>
      <AnimatePresence>
        {selectedProject && <ProjectDetailsDrawer project={selectedProject} onClose={() => setSelectedProject(null)} />}
      </AnimatePresence>
    </MainLayout>
  );
}
