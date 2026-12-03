import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useCountUp } from 'react-countup';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpLeft,
  BadgeCheck,
  Calculator,
  CheckCircle2,
  DollarSign,
  Download,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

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
  roiGrade: 'A' | 'B' | 'C';
  progress: number;
}

const fundedProjects: FundedProject[] = [
  { id: 'PRJ-001', name: 'إعادة بناء 200 وحدة سكنية', location: 'حمص - الوعر', budget: 12500000, spent: 7750000, beneficiaries: 45000, roiGrade: 'A', progress: 62 },
  { id: 'PRJ-002', name: 'تأهيل مستشفى دوما', location: 'ريف دمشق - دوما', budget: 4800000, spent: 2160000, beneficiaries: 28000, roiGrade: 'A', progress: 45 },
  { id: 'PRJ-003', name: 'فتح طريق حلب - دمشق', location: 'حلب', budget: 2100000, spent: 2100000, beneficiaries: 120000, roiGrade: 'A', progress: 100 },
  { id: 'PRJ-004', name: 'إعادة بناء مدرسة الجلوم', location: 'حلب - الجلوم', budget: 1200000, spent: 0, beneficiaries: 1500, roiGrade: 'C', progress: 15 },
];

const gradeStyles = {
  A: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  B: 'border-amber-200 bg-amber-50 text-amber-700',
  C: 'border-slate-200 bg-slate-100 text-slate-600',
};

const compactMoney = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});
const wholeNumber = new Intl.NumberFormat('en-US');
const formatMoney = (amount: number) => compactMoney.format(amount);
const calculateROI = (project: FundedProject) => project.beneficiaries / (project.budget / 1_000);

function AnimatedNumber({ value, decimals = 0, suffix = '' }: { value: number; decimals?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null!);
  const reduceMotion = useReducedMotion() ?? false;
  useCountUp({
    ref,
    start: 0,
    end: value,
    duration: reduceMotion ? 0.01 : 1.8,
    decimals,
    separator: ',',
    suffix,
  });

  return <span ref={ref}>0</span>;
}

function TransparencyScore({ value, reduceMotion }: { value: number; reduceMotion: boolean }) {
  return (
    <div className="relative mx-auto h-40 w-40" role="img" aria-label={`درجة الشفافية ${value} من 100`}>
      <svg viewBox="0 0 120 120" className="-rotate-90">
        <circle cx="60" cy="60" r="49" fill="none" stroke="#F5EFE7" strokeWidth="9" />
        <motion.circle
          cx="60"
          cy="60"
          r="49"
          fill="none"
          stroke="#8D6032"
          strokeWidth="9"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100 100"
          initial={{ strokeDashoffset: 100 }}
          animate={{ strokeDashoffset: 100 - value }}
          transition={{ duration: reduceMotion ? 0 : 1.3, ease: 'easeOut', delay: 0.2 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-4xl font-black tabular-nums text-[#5C4033]">{value}</p>
        <p className="text-xs font-semibold text-slate-400">من 100</p>
      </div>
    </div>
  );
}

function FundedProjectCard({
  project,
  index,
  onSelect,
  reduceMotion,
}: {
  project: FundedProject;
  index: number;
  onSelect: () => void;
  reduceMotion: boolean;
}) {
  return (
    <motion.button
      type="button"
      layout
      onClick={onSelect}
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : index * 0.07 }}
      whileHover={reduceMotion ? undefined : { y: -3, scale: 1.005 }}
      whileTap={reduceMotion ? undefined : { scale: 0.995 }}
      aria-label={`احسب العائد على الإعمار لمشروع ${project.name}`}
      className="group w-full rounded-2xl border border-slate-200/80 bg-white p-5 text-right shadow-sm transition-colors hover:border-amber-200 hover:shadow-[0_16px_40px_-24px_rgba(27,42,74,0.4)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2">
            <span className="text-[10px] font-bold tracking-[0.14em] text-slate-400">{project.id}</span>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${gradeStyles[project.roiGrade]}`}>
              ROI {project.roiGrade}
            </span>
          </div>
          <h3 className="text-base font-extrabold leading-7 text-slate-800 transition-colors group-hover:text-[#5C4033]">{project.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {project.location}
          </p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-colors group-hover:bg-amber-100">
          <Calculator className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-600">نسبة الإنجاز</span>
          <span className="font-extrabold tabular-nums text-[#5C4033]">{project.progress}%</span>
        </div>
        <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-100">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${project.progress}%` }}
            transition={{ duration: reduceMotion ? 0 : 1, ease: 'easeOut', delay: 0.15 + index * 0.06 }}
            className="absolute inset-y-0 right-0 overflow-hidden rounded-full bg-gradient-to-l from-[#8D6032] to-[#AE793D]"
          >
            {!reduceMotion && (
              <motion.span
                aria-hidden="true"
                className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                animate={{ x: ['120%', '-220%'] }}
                transition={{ duration: 2.2, ease: 'linear', repeat: Infinity, repeatDelay: 0.35 }}
              />
            )}
          </motion.div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-[10px] text-slate-400">الميزانية</p>
          <p className="mt-1 text-xs font-extrabold text-slate-700">{formatMoney(project.budget)}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-400">المصروف</p>
          <p className="mt-1 text-xs font-extrabold text-emerald-700">{formatMoney(project.spent)}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-400">المستفيدون</p>
          <p className="mt-1 text-xs font-extrabold text-slate-700">{wholeNumber.format(project.beneficiaries)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-end gap-1 text-xs font-bold text-amber-700">
        عرض حاسبة العائد <ArrowUpLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>
    </motion.button>
  );
}

function ROIModal({ project, onClose, reduceMotion }: {
  project: FundedProject;
  onClose: () => void;
  reduceMotion: boolean;
}) {
  const roi = calculateROI(project);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <motion.section
        initial={{ opacity: 0, y: reduceMotion ? 0 : 18, scale: reduceMotion ? 1 : 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: reduceMotion ? 0 : 12, scale: reduceMotion ? 1 : 0.98 }}
        transition={{ duration: reduceMotion ? 0 : 0.28, ease: 'easeOut' }}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="roi-modal-title"
      >
        <div className="relative overflow-hidden bg-gradient-to-l from-[#5C4033] to-[#3E2A20] px-6 pb-7 pt-6 text-white sm:px-8">
          <div className="absolute -left-12 -top-20 h-48 w-48 rounded-full bg-amber-300/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-amber-300">
                <TrendingUp className="h-5 w-5" />
              </span>
              <p className="text-xs font-bold text-amber-200">حاسبة الأثر الاجتماعي</p>
              <h2 id="roi-modal-title" className="mt-1 text-xl font-black leading-8">العائد على الإعمار</h2>
              <p className="mt-1 text-sm text-slate-200">{project.name}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق الحاسبة" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-5 p-6 sm:p-8">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <p className="mb-2 text-xs font-bold text-slate-500">طريقة الحساب</p>
            <p className="text-center font-mono text-sm font-bold text-[#5C4033]" dir="ltr">
              ROI = Beneficiaries ÷ (Budget ÷ 1,000)
            </p>
            <p className="mt-2 text-center text-xs leading-5 text-slate-500">عدد المستفيدين لكل 1,000 دولار من الميزانية</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-amber-50 p-4">
              <p className="text-xs text-slate-500">الميزانية المعتمدة</p>
              <p className="mt-2 text-lg font-black text-amber-700">{formatMoney(project.budget)}</p>
            </div>
            <div className="rounded-2xl bg-blue-50 p-4">
              <p className="text-xs text-slate-500">إجمالي المستفيدين</p>
              <p className="mt-2 text-lg font-black text-blue-700">{wholeNumber.format(project.beneficiaries)}</p>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.18 }}
            className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 text-center"
            aria-live="polite"
          >
            <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-slate-500">العائد الاجتماعي المحسوب</p>
            <p className="mt-1 text-4xl font-black tabular-nums text-emerald-700">
              <AnimatedNumber value={roi} decimals={1} />
            </p>
            <p className="mt-1 text-xs text-slate-500">مستفيد لكل 1,000 دولار</p>
            <span className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-extrabold ${gradeStyles[project.roiGrade]}`}>
              تصنيف المشروع: {project.roiGrade}
            </span>
          </motion.div>

          <button type="button" onClick={onClose} className="w-full rounded-xl bg-[#5C4033] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#3E2A20]">
            تم، العودة إلى لوحة الشفافية
          </button>
        </div>
      </motion.section>
    </motion.div>
  );
}

export default function TransparencyPage({ userRole }: TransparencyPageProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [selectedProject, setSelectedProject] = useState<FundedProject | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);

  const totalFunds = fundedProjects.reduce((sum, project) => sum + project.budget, 0);
  const totalSpent = fundedProjects.reduce((sum, project) => sum + project.spent, 0);
  const totalBeneficiaries = fundedProjects.reduce((sum, project) => sum + project.beneficiaries, 0);
  const disbursementRate = Math.round((totalSpent / totalFunds) * 100);
  const transparencyScore = 94;

  const handleDownload = () => {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const rows = [
        ['رقم المشروع', 'المشروع', 'الموقع', 'الميزانية بالدولار', 'المصروف بالدولار', 'المستفيدون', 'الإنجاز %', 'مستفيد لكل 1000 دولار'],
        ...fundedProjects.map((project) => [
          project.id,
          project.name,
          project.location,
          String(project.budget),
          String(project.spent),
          String(project.beneficiaries),
          String(project.progress),
          calculateROI(project).toFixed(1),
        ]),
      ];
      const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\r\n')}`;
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'emaar-transparency-report.csv';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      window.setTimeout(() => setIsDownloading(false), 650);
    } catch (error) {
      console.error('Failed to generate the transparency report.', error);
      setDownloadError('تعذر إعداد التقرير. حاول مرة أخرى.');
      setIsDownloading(false);
    }
  };

  const handleRipple = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setRipple({
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
      id: Date.now(),
    });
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
        <motion.section
          initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.4 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#7B5B4A] p-6 text-white shadow-xl shadow-[#5C4033]/10 sm:p-8"
        >
          <div className="pointer-events-none absolute -left-12 -top-24 h-72 w-72 rounded-full bg-amber-300/10 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-1/3 h-40 w-40 rounded-full bg-emerald-300/10 blur-3xl" />
          <div className="relative">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-100 backdrop-blur">
                  <ShieldCheck className="h-4 w-4 text-amber-300" />
                  بيانات مالية موثقة ومفتوحة
                </div>
                <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">الشفافية تصنع الثقة</h1>
                <p className="mt-3 max-w-xl text-sm leading-7 text-slate-200 sm:text-base">
                  تابع أثر كل مساهمة، واطّلع على تقدم المشاريع والموارد التي تصل مباشرةً إلى المجتمعات.
                </p>
              </div>

              <div className="flex flex-col items-start gap-2">
                <motion.button
                  type="button"
                  onPointerDown={handleRipple}
                  onClick={handleDownload}
                  disabled={isDownloading}
                  whileHover={reduceMotion ? undefined : { y: -2 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  className="relative flex min-h-12 items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 px-5 py-3 text-sm font-extrabold text-[#5C4033] shadow-lg shadow-black/10 transition disabled:cursor-wait disabled:opacity-80"
                >
                  <AnimatePresence>
                    {ripple && (
                      <motion.span
                        key={ripple.id}
                        initial={{ scale: 0, opacity: 0.5 }}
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
                        className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#5C4033]/30 border-t-[#5C4033]"
                      />
                      جارٍ إعداد التقرير...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      تنزيل التقرير الكامل
                    </>
                  )}
                </motion.button>
                {downloadError && <p role="alert" className="text-xs font-semibold text-rose-100">{downloadError}</p>}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <motion.div
                initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.12 }}
                className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-sm"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">إجمالي الأموال المخصصة</span>
                  <span className="rounded-lg bg-amber-400/15 p-2 text-amber-300"><DollarSign className="h-4 w-4" /></span>
                </div>
                <p className="text-3xl font-black tabular-nums sm:text-4xl"><AnimatedNumber value={totalFunds / 1_000_000} decimals={1} suffix=" مليون $" /></p>
                <p className="mt-1 text-[11px] text-slate-400">عبر {fundedProjects.length} مشاريع ممولة</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.2 }}
                className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-sm"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">إجمالي الأموال المصروفة</span>
                  <span className="rounded-lg bg-emerald-400/15 p-2 text-emerald-300"><CheckCircle2 className="h-4 w-4" /></span>
                </div>
                <p className="text-3xl font-black tabular-nums sm:text-4xl"><AnimatedNumber value={totalSpent / 1_000_000} decimals={2} suffix=" مليون $" /></p>
                <p className="mt-1 text-[11px] text-slate-400">{disbursementRate}% من إجمالي المخصصات</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.28 }}
                className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-sm"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">المستفيدون من المشاريع</span>
                  <span className="rounded-lg bg-blue-300/15 p-2 text-blue-200"><Users className="h-4 w-4" /></span>
                </div>
                <p className="text-3xl font-black tabular-nums sm:text-4xl"><AnimatedNumber value={totalBeneficiaries} /></p>
                <p className="mt-1 text-[11px] text-slate-400">مستفيد من جهود إعادة الإعمار</p>
              </motion.div>
            </div>
          </div>
        </motion.section>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <motion.section
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : 0.12 }}
            aria-labelledby="funded-projects-title"
          >
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-emerald-700">أثر موثّق خطوة بخطوة</p>
                <h2 id="funded-projects-title" className="mt-1 text-xl font-black text-slate-800">المشاريع الممولة</h2>
              </div>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-500">
                {fundedProjects.length} مشاريع
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
              {fundedProjects.map((project, index) => (
                <FundedProjectCard
                  key={project.id}
                  project={project}
                  index={index}
                  onSelect={() => setSelectedProject(project)}
                  reduceMotion={reduceMotion}
                />
              ))}
            </div>
          </motion.section>

          <motion.aside
            initial={{ opacity: 0, x: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : 0.18 }}
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
            aria-labelledby="transparency-score-title"
          >
            <div className="border-b border-slate-100 bg-gradient-to-l from-slate-50 to-white px-5 py-5">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><BadgeCheck className="h-5 w-5" /></span>
                <div>
                  <h2 id="transparency-score-title" className="font-extrabold text-slate-800">مؤشر الشفافية</h2>
                  <p className="text-xs text-slate-400">مستوى الإفصاح العام</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              <TransparencyScore value={transparencyScore} reduceMotion={reduceMotion} />
              <div className="mt-4 rounded-2xl bg-emerald-50/80 p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  مستوى إفصاح مرتفع
                </p>
                <p className="mt-2 text-xs leading-6 text-emerald-800/70">تُنشر بيانات الميزانيات والصرف والتقدم والمستفيدين لكل مشروع.</p>
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-slate-500">توثيق المصروفات</span>
                    <span className="font-bold text-slate-700">{disbursementRate}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${disbursementRate}%` }} transition={{ duration: reduceMotion ? 0 : 1, delay: 0.25 }} className="h-full rounded-full bg-emerald-500" />
                  </div>
                </div>
                <div>
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-slate-500">بيانات المستفيدين</span>
                    <span className="font-bold text-slate-700">100%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <motion.div initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: reduceMotion ? 0 : 1, delay: 0.4 }} className="h-full rounded-full bg-[#5C4033]" />
                  </div>
                </div>
              </div>

              <p className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                بيانات توضيحية قابلة للتحديث عند ربط المنصة بالمصدر المالي.
              </p>
            </div>
          </motion.aside>
        </div>
      </motion.div>

      <AnimatePresence>
        {selectedProject && (
          <ROIModal
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
            reduceMotion={reduceMotion}
          />
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
