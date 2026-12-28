import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  MapPin,
  AlertTriangle,
  FileDown,
  TrendingUp,
  User,
  Calendar,
  DollarSign,
  ShieldCheck,
  Loader2,
  ChevronLeft,
  History,
  Users,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';
import type { Project, ProjectStatus } from '../../types/project.types';

interface ProjectDetailsPageProps {
  userRole: UserRole;
}

const MOCK_PROJECTS: Record<
  string,
  Project & {
    beneficiaries: number;
    description: string;
    history: { ts: string; by: string; action: string }[];
  }
> = {
  'PRJ-001': {
    id: 'PRJ-001',
    name: 'إعادة بناء 200 وحدة سكنية',
    sector: 'housing',
    pcode: 'SY02',
    regionName: 'حلب - الجلوم',
    status: 'pending_engineer',
    verificationRate: 62,
    roiGrade: 'A',
    createdAt: '2026-02-10',
    createdBy: 'أحمد الخطيب',
    beneficiaries: 45000,
    description:
      'إعادة بناء 200 وحدة سكنية متضررة كلياً في حي الجلوم بحلب، مع توفير بنية تحتية متكاملة.',
    history: [
      { ts: '2026-02-10 09:15', by: 'أحمد الخطيب', action: 'إنشاء المشروع' },
      { ts: '2026-02-11 14:30', by: 'النظام', action: 'إرسال إلى المهندس' },
    ],
  },
  'PRJ-002': {
    id: 'PRJ-002',
    name: 'تأهيل مستشفى دوما',
    sector: 'health',
    pcode: 'SY14',
    regionName: 'ريف دمشق - دوما',
    status: 'approved',
    verificationRate: 85,
    roiGrade: 'A',
    createdAt: '2026-02-08',
    createdBy: 'أحمد الخطيب',
    beneficiaries: 120000,
    description:
      'تأهيل مستشفى دوما الوطني بسعة 120 سريراً مع أقسام طوارئ وعمليات.',
    history: [
      { ts: '2026-02-08 11:00', by: 'أحمد الخطيب', action: 'إنشاء المشروع' },
      { ts: '2026-02-09 16:45', by: 'م. سامر', action: 'اعتماد المشروع' },
    ],
  },
  'PRJ-003': {
    id: 'PRJ-003',
    name: 'فتح طريق حلب - دمشق',
    sector: 'infrastructure',
    pcode: 'SY02',
    regionName: 'حلب',
    status: 'completed',
    verificationRate: 100,
    roiGrade: 'B',
    createdAt: '2025-12-15',
    createdBy: 'أحمد الخطيب',
    beneficiaries: 500000,
    description: 'إعادة فتح الطريق الدولي حلب - دمشق بطول 355 كم.',
    history: [
      { ts: '2025-12-15 08:00', by: 'أحمد الخطيب', action: 'إنشاء المشروع' },
      { ts: '2026-01-20 10:00', by: 'م. ليلى', action: 'اعتماد المشروع' },
      { ts: '2026-02-01 17:00', by: 'النظام', action: 'إكمال المشروع' },
    ],
  },
};

const SECTOR_LABELS: Record<string, string> = {
  housing: 'سكني',
  health: 'صحي',
  education: 'تعليمي',
  infrastructure: 'بنية تحتية',
};

const STATUS_STYLES: Record<
  ProjectStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  draft: { label: 'مسودة', bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500' },
  pending_engineer: {
    label: 'بانتظار المهندس',
    bg: 'bg-amber-100',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
  },
  approved: {
    label: 'معتمد',
    bg: 'bg-[#6B7A4A]/15',
    text: 'text-[#6B7A4A]',
    dot: 'bg-[#6B7A4A]',
  },
  in_progress: {
    label: 'قيد التنفيذ',
    bg: 'bg-[#4A6372]/15',
    text: 'text-[#4A6372]',
    dot: 'bg-[#4A6372]',
  },
  completed: {
    label: 'مكتمل',
    bg: 'bg-[#6B3A1F]/15',
    text: 'text-[#6B3A1F]',
    dot: 'bg-[#6B3A1F]',
  },
};

const ROI_STYLES: Record<string, string> = {
  A: 'from-[#6B7A4A] to-[#4D5938]',
  B: 'from-[#B87333] to-[#8B4513]',
  C: 'from-[#96754F] to-[#6B4A2E]',
};

const formatNumber = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('ar-SY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(d));


const pageVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function ProjectDetailsPage({ userRole }: ProjectDetailsPageProps) {
  const { id } = useParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<(typeof MOCK_PROJECTS)[string] | null>(null);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      const found = id ? MOCK_PROJECTS[id] : null;
      setProject(found ?? null);
      setLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, [id]);

  const handleExport = () => {
    if (!project) return;
    const payload = {
      project,
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project-${project.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <MainLayout userRole={userRole}>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#B87333]" />
            <p className="mt-3 text-sm text-[#96754F]">جاري تحميل المشروع...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!project) {
    return (
      <MainLayout userRole={userRole}>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="max-w-md text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#FAF3E8] text-[#96754F]">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-extrabold text-[#2D1B0E]">المشروع غير موجود</h1>
            <p className="mt-2 text-sm text-[#6B4A2E]">
              لا يمكن العثور على المشروع "{id}".
            </p>
            <Link
              to="/projects"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
            >
              <ArrowRight className="h-4 w-4" />
              العودة إلى المشاريع
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  const status = STATUS_STYLES[project.status];

  return (
    <MainLayout userRole={userRole}>
      <motion.div
        className="space-y-6 pb-8"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.header variants={itemVariants}>
          <nav className="mb-3 flex items-center gap-1.5 text-xs text-[#96754F]">
            <Link to="/projects" className="transition hover:text-[#6B3A1F]">
              المشاريع
            </Link>
            <ChevronLeft className="h-3 w-3" />
            <span className="font-bold text-[#2D1B0E]">{project.id}</span>
          </nav>

          <div className="page-banner">
            <div className="pointer-events-none absolute -left-10 -top-20 h-48 w-48 rounded-full bg-[#B87333]/20 blur-3xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full ${status.bg} px-2.5 py-1 text-[10px] font-bold ${status.text}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/80">
                    {SECTOR_LABELS[project.sector]}
                  </span>
                  {project.roiGrade && (
                    <span
                      className={`inline-grid h-5 w-5 place-items-center rounded-full bg-gradient-to-br ${ROI_STYLES[project.roiGrade]} text-[9px] font-bold`}
                    >
                      {project.roiGrade}
                    </span>
                  )}
                </div>
                <h1 className="text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">
                  {project.name}
                </h1>
                {project.description && (
                  <p className="mt-2 max-w-2xl text-xs leading-6 text-white/70">
                    {project.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/60">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {project.regionName}
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {project.createdBy}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(project.createdAt)}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  onClick={handleExport}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
                  aria-label="تصدير"
                >
                  <FileDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.header>

        <motion.section
          variants={itemVariants}
          className="grid grid-cols-2 gap-3 lg:grid-cols-3"
        >
          <KpiChip
            icon={ShieldCheck}
            label="نسبة التحقق"
            value={`${project.verificationRate}%`}
            accent="#6B7A4A"
          />
          <KpiChip
            icon={Users}
            label="المستفيدون"
            value={formatNumber(project.beneficiaries)}
            accent="#4A6372"
          />
          <KpiChip
            icon={TrendingUp}
            label="تصنيف ROI"
            value={project.roiGrade ?? '—'}
            accent="#B87333"
          />
        </motion.section>

        <motion.section
          variants={itemVariants}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm sm:p-5"
        >
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#2D1B0E]">
            <History className="h-4 w-4 text-[#B87333]" />
            سجل المشروع
          </h2>
          <ol className="relative space-y-3 border-r border-[#E5D5BF] pr-4">
            {project.history.map((h, i) => (
              <li key={i} className="relative">
                <span className="absolute -right-[21px] top-1 h-2 w-2 rounded-full bg-[#B87333] ring-2 ring-white" />
                <p className="text-xs font-bold text-[#2D1B0E]">{h.action}</p>
                <p className="text-[10px] text-[#96754F]">
                  {h.ts} · {h.by}
                </p>
              </li>
            ))}
          </ol>
        </motion.section>
      </motion.div>

    </MainLayout>
  );
}

function KpiChip({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof DollarSign;
  label: string;
  value: string;
  accent: string;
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
    </div>
  );
}
