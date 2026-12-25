import { Link } from 'react-router-dom';
import CountUpModule from 'react-countup';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  getDashboard, getFieldTasks, getMyFieldTasks, getHazards,
  type Dashboard, type Notice,
} from '../../lib/api';
import {
  Activity,
  ArrowLeft,
  ArrowUpLeft,
  BarChart3,
  BellRing,
  Building2,
  CalendarDays,
  Calculator,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  FolderPlus,
  HardHat,
  ListOrdered,
  MapPin,
  MapPinned,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import MapView from '../../components/map/MapView';
import AIAssistantWidget from '../../components/assistant/AIAssistantWidget';
import type { UserRole } from '../../types/user.types';

// Vite exposes react-countup's CommonJS default as a wrapper object.
const CountUp =
  typeof CountUpModule === 'function'
    ? CountUpModule
    : (CountUpModule as unknown as { default: typeof CountUpModule }).default;

interface DashboardPageProps {
  userRole: UserRole;
}

interface DashboardAction {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
  tone: 'amber' | 'green' | 'blue' | 'violet';
}

const now = new Date();
const currentDate = new Intl.DateTimeFormat('ar-SY', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(now);
const syncFormatter = new Intl.DateTimeFormat('ar-SY', {
  hour: 'numeric',
  minute: '2-digit',
});

/* ============================================================
   KPIs — ألوان متوافقة مع لوحة "البني الخيالي"
   ============================================================ */
const cardStyles = [
  {
    label: 'الأضرار المقيّمة',
    key: 'total_damage' as const,
    unit: 'ضرراً',
    icon: Building2,
    detail: 'إجمالي الأضرار الموثّقة',
    trendUp: true,
    gradient: 'from-[#6B3A1F] to-[#B87333]',
    glow: 'rgba(107, 58, 31, 0.35)',
  },
  {
    label: 'المناطق المتضررة',
    key: 'affected_regions' as const,
    unit: 'منطقة',
    icon: MapPin,
    detail: '',
    trendUp: true,
    gradient: 'from-[#8B4513] to-[#D2691E]',
    glow: 'rgba(139, 69, 19, 0.35)',
  },
  {
    label: 'المشاريع النشطة',
    key: 'active_projects' as const,
    unit: 'مشروعاً',
    icon: HardHat,
    detail: 'جهود إعادة البناء مستمرة',
    trendUp: true,
    gradient: 'from-[#8B6F47] to-[#C4A77D]',
    glow: 'rgba(139, 111, 71, 0.35)',
  },
  {
    label: 'الميزانية المقدّرة',
    key: 'estimated_budget' as const,
    unit: 'مليار دولار',
    icon: Wallet,
    detail: 'تقدير الاحتياج الإجمالي',
    trendUp: false,
    gradient: 'from-[#3D2317] to-[#6B3A1F]',
    glow: 'rgba(61, 35, 23, 0.35)',
  },
];

const actionsByRole: Record<UserRole, DashboardAction[]> = {
  engineer: [
    { title: 'تحليل جديد', description: 'ابدأ تقييماً للأضرار', to: '/damage-analysis', icon: ScanSearch, tone: 'amber' },
    { title: 'مراجعة التقييمات', description: 'اعتمد النتائج المعلّقة', to: '/pending-reviews', icon: CheckCircle2, tone: 'green' },
    { title: 'أسعار المواد', description: 'راجع كلفة مواد البناء', to: '/material-prices', icon: Calculator, tone: 'blue' },
    { title: 'الخريطة التفاعلية', description: 'استكشف بيانات المناطق', to: '/map', icon: MapPinned, tone: 'violet' },
  ],
  gov_employee: [
    { title: 'إضافة مشروع', description: 'استعرض وأدر المشاريع', to: '/projects', icon: FolderPlus, tone: 'amber' },
    { title: 'ترتيب الأولويات', description: 'حدّد الاحتياج الأهم', to: '/priorities', icon: ListOrdered, tone: 'green' },
    { title: 'تقدير التكاليف', description: 'راجع تقديرات الميزانية', to: '/costs', icon: Calculator, tone: 'blue' },
    { title: 'عرض التقارير', description: 'اطّلع على ملخص الأداء', to: '/reports', icon: FileText, tone: 'violet' },
  ],
  field_team: [
    { title: 'المهام الميدانية', description: 'تابع مهامك الحالية', to: '/field-tasks', icon: CheckCircle2, tone: 'amber' },
    { title: 'المشاريع', description: 'تابع أعمال إعادة البناء', to: '/projects', icon: FolderPlus, tone: 'green' },
    { title: 'الخريطة التفاعلية', description: 'استكشف المواقع القريبة', to: '/map', icon: MapPinned, tone: 'blue' },
  ],
  donor: [
    { title: 'المشاريع', description: 'استكشف المبادرات النشطة', to: '/projects', icon: FolderPlus, tone: 'amber' },
    { title: 'الشفافية المفتوحة', description: 'راجع أثر التمويل', to: '/transparency', icon: Eye, tone: 'blue' },
    { title: 'الخريطة التفاعلية', description: 'استكشف الاحتياجات', to: '/map', icon: MapPinned, tone: 'violet' },
  ],
  admin: [
    { title: 'ملخص المؤشرات', description: 'العودة إلى لوحة المتابعة', to: '/summary', icon: BarChart3, tone: 'amber' },
    { title: 'سجل التدقيق', description: 'راجع نشاط المنصة', to: '/audit-log', icon: ShieldCheck, tone: 'green' },
    { title: 'الخريطة التفاعلية', description: 'استكشف بيانات المناطق', to: '/map', icon: MapPinned, tone: 'blue' },
    { title: 'المساعد الذكي', description: 'اسأل عن بيانات المنصة', to: '/assistant', icon: Sparkles, tone: 'violet' },
  ],
};

type Metric = typeof cardStyles[number]['key'] | 'field_tasks_count' | 'hazards_active';
const visibleMetrics: Record<UserRole, Metric[]> = {
  engineer: ['total_damage', 'affected_regions', 'field_tasks_count'],
  gov_employee: ['total_damage', 'affected_regions', 'active_projects', 'estimated_budget', 'hazards_active'],
  donor: ['active_projects', 'estimated_budget'],
  field_team: ['field_tasks_count', 'hazards_active'],
  admin: ['total_damage', 'affected_regions', 'active_projects', 'estimated_budget', 'field_tasks_count', 'hazards_active'],
};

const templates = [
  ...cardStyles,
  { ...cardStyles[2], key: 'field_tasks_count' as const, label: 'المهام الميدانية', unit: '', detail: '', icon: CheckCircle2 },
  { ...cardStyles[1], key: 'hazards_active' as const, label: 'المخاطر الأمنية', unit: '', detail: '', icon: ShieldCheck },
];

type Card = typeof templates[number] & { value?: number; trend: string };
type TaskCounts = Record<'pending' | 'in_progress' | 'completed', number>;

function useDashboard(role: UserRole, userId?: string) {
  const [metrics, setMetrics] = useState<Dashboard>();
  const [tasks, setTasks] = useState<TaskCounts>();
  const [activeHazards, setActiveHazards] = useState<number>();
  const [syncedAt, setSyncedAt] = useState<Date>();

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const visible = visibleMetrics[role];
    getDashboard().then(data => {
      if (!active) return;
      setMetrics(data);
      setSyncedAt(new Date());
    }).catch(console.error);

    if (visible.includes('field_tasks_count')) {
      const request = role === 'field_team' ? getMyFieldTasks()
        : getFieldTasks(role === 'engineer' ? userId : undefined);
      request.then(rows => {
        const counts = { pending: 0, in_progress: 0, completed: 0 };
        for (const row of rows) counts[row.status]++;
        if (active) setTasks(counts);
      }).catch(console.error);
    }
    if (visible.includes('hazards_active')) {
      getHazards(false).then(data => {
        if (active) setActiveHazards(data.features.length);
      }).catch(console.error);
    }
    return () => { active = false; };
  }, [role, userId]);

  const kpis: Card[] = templates.filter(card => visibleMetrics[role].includes(card.key)).map(card => {
    let value = metrics?.[card.key];
    let unit = card.unit;
    let detail = card.detail;
    let trend = '';
    if (card.key === 'field_tasks_count' && tasks) {
      value = tasks.pending + tasks.in_progress + tasks.completed;
      trend = 'بانتظار التنفيذ ' + tasks.pending;
      detail = 'قيد التنفيذ ' + tasks.in_progress + ' · مكتملة ' + tasks.completed;
    }
    if (card.key === 'hazards_active') value = activeHazards ?? value;
    if (card.key === 'estimated_budget' && value !== undefined) {
      if (value >= 1e9) value /= 1e9;
      else unit = 'دولار';
    }
    return { ...card, value, unit, detail, trend };
  });

  return { kpis, distribution: metrics?.damage_distribution, syncedAt };
}

/* ============================================================
   Animations
   ============================================================ */
const sectionVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

const staggerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.04 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ============================================================
   Styles — مرفوعة إلى useMemo، ومتوافقة مع البني الخيالي
   ============================================================ */
const useDashboardStyles = () =>
  useMemo(
    () => `
  .dashboard-premium {
    font-family: 'Tajawal', sans-serif;
  }

  .dashboard-premium h1,
  .dashboard-premium h2,
  .dashboard-premium h3 {
    font-family: 'Cairo', 'Tajawal', sans-serif;
  }

  /* ---- KPI Card ---- */
  .kpi-card {
    position: relative;
    border-radius: 18px;
    background: linear-gradient(145deg, #FFFFFF 0%, #FDF8F0 100%);
    border: 1px solid #E5D5BF;
    box-shadow: 0 4px 14px rgba(107, 58, 31, 0.06);
    transition: transform 280ms cubic-bezier(0.4, 0, 0.2, 1),
                box-shadow 280ms cubic-bezier(0.4, 0, 0.2, 1),
                border-color 280ms;
    overflow: hidden;
  }

  .kpi-card::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    background: linear-gradient(135deg, transparent 40%, rgba(232, 182, 122, 0.6), transparent 60%);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
            mask-composite: exclude;
    opacity: 0;
    transition: opacity 280ms;
    pointer-events: none;
  }

  .kpi-card:hover {
    transform: translateY(-6px);
    box-shadow: 0 20px 48px rgba(107, 58, 31, 0.16),
                0 0 32px rgba(232, 182, 122, 0.12);
    border-color: #E8B67A;
  }

  .kpi-card:hover::before {
    opacity: 1;
  }

  /* ---- Action Card ---- */
  .action-card {
    position: relative;
    border-radius: 16px;
    background: linear-gradient(135deg, #FFFFFF 0%, #FDF8F0 100%);
    border: 1px solid #E5D5BF;
    transition: all 280ms cubic-bezier(0.4, 0, 0.2, 1);
    overflow: hidden;
  }

  .action-card::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: var(--action-gradient);
    transform: scaleX(0);
    transform-origin: right;
    transition: transform 320ms cubic-bezier(0.4, 0, 0.2, 1);
  }

  .action-card:hover::after {
    transform: scaleX(1);
  }

  .action-card[data-tone='amber'] { --action-gradient: linear-gradient(90deg, #8B4513, #D2691E); }
  .action-card[data-tone='green'] { --action-gradient: linear-gradient(90deg, #6B7A4A, #8B6F47); }
  .action-card[data-tone='blue']  { --action-gradient: linear-gradient(90deg, #4A6372, #6B8FA8); }
  .action-card[data-tone='violet']{ --action-gradient: linear-gradient(90deg, #8B5A8B, #C4A77D); }

  /* ---- Timeline ---- */
  .dashboard-timeline::before {
    content: '';
    position: absolute;
    top: 12px;
    right: 15px;
    bottom: 20px;
    width: 1px;
    background: linear-gradient(#E5D5BF 70%, transparent);
  }

  /* ---- Pulse ---- */
  .dashboard-status-pulse {
    animation: dashboard-pulse 1.8s ease-out infinite;
  }

  @keyframes dashboard-pulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(100, 114, 70, 0.5); }
    55%      { box-shadow: 0 0 0 7px rgba(100, 114, 70, 0); }
  }

  /* ---- Shimmer on hero ---- */
  @keyframes hero-shimmer {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }

  .hero-shimmer::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
    transform: translateX(-100%);
    animation: hero-shimmer 4s ease-in-out infinite;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .dashboard-status-pulse,
    .hero-shimmer::after {
      animation: none;
    }
    .kpi-card,
    .action-card {
      transition: none;
    }
  }
`,
    []
  );

/* ============================================================
   Sub-components
   ============================================================ */
function KpiCard({
  kpi,
  shouldReduceMotion,
}: {
  kpi: Card;
  index: number;
  shouldReduceMotion: boolean;
}) {
  const Icon = kpi.icon;

  return (
    <motion.article
      data-metric={kpi.key}
      variants={itemVariants}
      className="kpi-card group relative overflow-hidden p-5"
      style={{ ['--glow' as string]: kpi.glow }}
      whileHover={
        shouldReduceMotion
          ? undefined
          : {
              y: -6,
              transition: { type: 'spring', stiffness: 300, damping: 20 },
            }
      }
    >
      {/* Glow blob */}
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: kpi.glow }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#6B4A2E]">{kpi.label}</p>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-3xl font-bold tracking-tight text-[#2D1B0E]">
              {kpi.value === undefined ? '—' : <CountUp
                decimals={Number.isInteger(kpi.value) ? 0 : 2}
                end={kpi.value}
                duration={shouldReduceMotion ? 0 : 1.8}
                separator=","
                useEasing
              />}
            </p>
            <span className="text-xs text-[#96754F]">{kpi.unit}</span>
          </div>
          {kpi.trend && <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#F5E6D3] px-2 py-0.5 text-[10px] font-bold text-[#6B3A1F]">
            <TrendingUp
              className={`h-3 w-3 ${kpi.trendUp ? '' : 'rotate-180 opacity-50'}`}
            />
            {kpi.trend}
          </div>}
        </div>

        <div
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${kpi.gradient} text-white shadow-lg ring-2 ring-white/80`}
          style={{ boxShadow: `0 8px 24px ${kpi.glow}` }}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="relative mt-4 border-t border-[#E5D5BF]/60 pt-3 text-xs text-[#96754F]">
        {kpi.detail}
      </p>

      {/* Bottom accent bar */}
      <div className={`absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r ${kpi.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />
    </motion.article>
  );
}

/* ============================================================
   Main Component
   ============================================================ */
export default function DashboardPage({ userRole }: DashboardPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const actions = actionsByRole[userRole];
  const { user, displayName } = useAuth();
  const { kpis, distribution, syncedAt } = useDashboard(userRole, user?.id);
  const lastSyncTime = syncedAt ? syncFormatter.format(syncedAt) : '—';
  const [notifications, setNotifications] = useState<Notice[]>([]);
  const recentActivity = notifications.slice(0, 3).map(row => ({
    id: row.id,
    title: row.message_content,
    detail: row.notification_type,
    time: new Date(row.created_at).toLocaleString('ar-SY'),
    tone: /hazard|revision|budget/.test(row.notification_type) ? 'amber'
      : /approved|completed/.test(row.notification_type) ? 'green' : 'blue',
  }));
  const styles = useDashboardStyles();

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const heroOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.6]);

  return (
    <MainLayout userRole={userRole} onNotifications={setNotifications}>
      <style>{styles}</style>
      <motion.div
        className="dashboard-premium space-y-6"
        initial={shouldReduceMotion ? false : 'hidden'}
        animate="visible"
        variants={sectionVariants}
      >
        {/* ============ HERO ============ */}
        <motion.section
          ref={heroRef}
          variants={sectionVariants}
          style={shouldReduceMotion ? undefined : { y: heroY, opacity: heroOpacity }}
          className="dashboard-hero hero-shimmer relative overflow-hidden rounded-2xl px-6 py-7 sm:px-9 sm:py-9"
        >
          {/* Decorative orbits */}
          <div className="pointer-events-none absolute -left-12 -top-24 h-72 w-72 rounded-full border border-[#E8B67A]/20 bg-[#E8B67A]/5" />
          <div className="pointer-events-none absolute -left-2 top-0 h-56 w-56 rounded-full border border-[#E8B67A]/10" />
          <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-[#B87333]/10 blur-3xl" />

          <div className="relative z-10 flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E8B67A]/60 bg-white/60 px-3 py-1.5 text-xs text-[#6B3A1F] backdrop-blur-sm">
                <span className="dashboard-status-pulse h-1.5 w-1.5 rounded-full bg-[#6B7A4A]" />
                مساحة إعمار · لوحة المتابعة
              </div>
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#2D1B0E] sm:text-4xl">
                مرحباً، {displayName} <span aria-hidden="true"></span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-[#6B4A2E] sm:text-base">
                هنا تبدأ الخطوة التالية نحو إعادة البناء — إليك آخر مستجدات العمل اليوم.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 self-start rounded-xl border border-[#E8B67A]/60 bg-white/70 px-4 py-3 text-sm text-[#6B4A2E] shadow-sm backdrop-blur-sm md:self-auto">
              <CalendarDays className="h-[18px] w-[18px] text-[#B87333]" />
              <span>{currentDate}</span>
            </div>
          </div>
        </motion.section>

        {/* ============ KPIs ============ */}
        <section aria-label="المؤشرات الرئيسية">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#96754F]">الصورة العامة</p>
              <h2 className="dashboard-heading mt-1 text-xl font-bold">مؤشرات التعافي</h2>
            </div>
            <span className="hidden items-center gap-1.5 text-xs text-[#96754F] sm:inline-flex">
              <Zap className="h-3 w-3 text-[#B87333]" />
              ملخص وطني
            </span>
          </div>

          <motion.div
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4"
            variants={staggerVariants}
            initial="hidden"
            animate="visible"
          >
            {kpis.map((kpi, i) => (
              <KpiCard
                key={kpi.label}
                kpi={kpi}
                index={i}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </motion.div>
        </section>

        {/* ============ QUICK ACTIONS ============ */}
        <section aria-labelledby="quick-actions-title">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#96754F]">ابدأ الآن</p>
              <h2 id="quick-actions-title" className="mt-1 text-xl font-bold text-[#2D1B0E]">
                إجراءات سريعة
              </h2>
            </div>
            <span className="hidden text-xs text-[#96754F] sm:inline">اختصارات لمساحة عملك</span>
          </div>

          <motion.div
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4"
            variants={staggerVariants}
            initial="hidden"
            animate="visible"
          >
            {actions.map((action) => (
              <motion.div key={action.title} variants={itemVariants}>
                <Link
                  to={action.to}
                  data-tone={action.tone}
                  className="action-card group flex min-h-[112px] items-center gap-4 p-4"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[15px] bg-[#FAF3E8] shadow-sm ring-1 ring-[#E5D5BF] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                    <action.icon className="h-5 w-5 text-[#6B3A1F]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-[#2D1B0E]">{action.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-[#6B4A2E]">{action.description}</p>
                  </div>
                  <ArrowUpLeft className="h-4 w-4 shrink-0 text-[#96754F] transition-transform duration-300 group-hover:-translate-x-1 group-hover:-translate-y-1" />
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ============ MAP + SIDE ============ */}
        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          <motion.article
            variants={sectionVariants}
            className="dashboard-map-card p-4 sm:p-5 xl:col-span-7"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#FAF3E8] text-[#6B3A1F]">
                    <MapPinned className="h-4 w-4" />
                  </div>
                  <h2 className="text-lg font-bold text-[#2D1B0E]">صورة الأضرار على الخريطة</h2>
                </div>
                <p className="mt-1 text-xs text-[#6B4A2E]">توزيع جغرافي يضع الاحتياج في سياقه</p>
              </div>
              <Link
                to="/map"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-[#6B3A1F] transition hover:bg-[#FAF3E8]"
              >
                عرض التفاصيل
                <ArrowUpLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="relative h-[400px] overflow-hidden rounded-xl ring-1 ring-[#E5D5BF]">
              <MapView distribution={distribution} boundariesOnly={userRole === 'donor'} />
              {/* Legend overlay */}
              <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-[#E5D5BF] bg-white/90 px-3 py-2 text-[10px] text-[#6B4A2E] shadow-sm backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#B91C1C]" />
                  أضرار جسيمة
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                  أضرار متوسطة
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#65A30D]" />
                  سليمة
                </div>
              </div>
            </div>
          </motion.article>

          <div className="space-y-5 xl:col-span-5">
            <motion.article variants={sectionVariants} className="dashboard-map-card p-4">
              <AIAssistantWidget />
            </motion.article>

            <motion.article
              variants={sectionVariants}
              className="dashboard-map-card p-5"
              aria-labelledby="recent-activity-title"
            >
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-wide text-[#96754F]">ما يحدث الآن</p>
                  <h2 id="recent-activity-title" className="mt-1 text-lg font-bold text-[#2D1B0E]">
                    النشاط الأخير
                  </h2>
                </div>
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#FAF3E8] text-[#6B3A1F]">
                  <Activity className="h-[18px] w-[18px]" />
                </div>
              </div>

              <motion.ol
                className="dashboard-timeline relative m-0 list-none space-y-5 p-0"
                variants={staggerVariants}
                initial={shouldReduceMotion ? false : 'hidden'}
                animate="visible"
              >
                {recentActivity.map((item) => {
                  const toneClasses: Record<string, string> = {
                    green: 'bg-[#6B7A4A]',
                    amber: 'bg-[#D4A05A]',
                    blue: 'bg-[#4A6372]',
                  };
                  return (
                    <motion.li
                      key={item.id}
                      variants={itemVariants}
                      className="relative flex gap-3"
                    >
                      <div className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-[3px] border-white bg-[#FAF3E8] shadow-sm">
                        <span className={`h-2 w-2 rounded-full ${toneClasses[item.tone]}`} />
                      </div>
                      <div className="min-w-0 flex-1 pb-1">
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                          <h3 className="text-sm font-bold text-[#2D1B0E]">{item.title}</h3>
                          <span className="shrink-0 text-[10px] text-[#96754F]">{item.time}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#6B4A2E]">{item.detail}</p>
                      </div>
                    </motion.li>
                  );
                })}
              </motion.ol>

              <Link
                to={
                  userRole === 'engineer'
                    ? '/pending-reviews'
                    : userRole === 'field_team'
                    ? '/field-tasks'
                    : '/projects'
                }
                className="group mt-4 inline-flex items-center gap-1.5 border-t border-[#E5D5BF] pt-3 text-xs font-bold text-[#6B3A1F] transition hover:text-[#B87333]"
              >
                استعرض المزيد
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
              </Link>
            </motion.article>

            <motion.article
              variants={sectionVariants}
              className="dashboard-map-card flex items-center justify-between gap-4 p-5"
              aria-label="حالة النظام"
            >
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#FAF3E8] text-[#6B3A1F]">
                  <BellRing className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#2D1B0E]">حالة النظام</h2>
                  <p className="mt-1 flex items-center gap-2 text-xs text-[#6B4A2E]">
                    <span className="dashboard-status-pulse h-2 w-2 rounded-full bg-[#6B7A4A]" />
                    {syncedAt ? 'جميع الأنظمة تعمل' : '—'}
                  </p>
                </div>
              </div>
              <div className="text-left">
                <p className="text-[10px] text-[#96754F]">آخر مزامنة</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#6B3A1F]">
                  <Clock3 className="h-3 w-3" />
                  {lastSyncTime}
                </p>
              </div>
            </motion.article>
          </div>
        </section>
      </motion.div>
    </MainLayout>
  );
}