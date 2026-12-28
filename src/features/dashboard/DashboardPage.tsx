import { Link } from 'react-router-dom';
import CountUpModule from 'react-countup';
import { motion, useReducedMotion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  getDashboard, getFieldTasks,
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
  ScanSearch,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  X,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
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
   مؤشرات لوحة التحكم
   ============================================================ */
const cardStyles = [
  {
    label: 'الأضرار المقيّمة',
    key: 'total_damage' as const,
    unit: 'أصلاً',
    icon: Building2,
    detail: 'أصول صُنّفت بضرر طفيف أو كبير أو دمار كامل',
  },
  {
    label: 'المناطق المتضررة',
    key: 'affected_regions' as const,
    unit: 'منطقة',
    icon: MapPin,
    detail: 'مناطق تضم أصولاً متضررة',
  },
  {
    label: 'المشاريع النشطة',
    key: 'active_projects' as const,
    unit: 'مشروعاً',
    icon: HardHat,
    detail: 'جهود إعادة البناء مستمرة',
  },
  {
    label: 'الميزانية المقدّرة',
    key: 'estimated_budget' as const,
    unit: 'مليار دولار',
    icon: Wallet,
    detail: 'تقدير الاحتياج الإجمالي',
  },
];

const actionsByRole: Record<UserRole, DashboardAction[]> = {
  engineer: [
    { title: 'تحليل جديد', description: 'ابدأ تقييماً للأضرار', to: '/damage-analysis', icon: ScanSearch, tone: 'amber' },
    { title: 'التقارير', description: 'تابع الخطط وأرسل نتائج الأضرار', to: '/pending-reviews', icon: CheckCircle2, tone: 'green' },
    { title: 'أسعار المواد', description: 'راجع كلفة مواد البناء', to: '/material-prices', icon: Calculator, tone: 'blue' },
  ],
  gov_employee: [
    { title: 'إضافة مشروع', description: 'حدّد أولويات المشروع', to: '/priorities', icon: FolderPlus, tone: 'amber' },
    { title: 'ترتيب الأولويات', description: 'حدّد الاحتياج الأهم', to: '/priorities', icon: ListOrdered, tone: 'green' },
    { title: 'عرض التقارير', description: 'اطّلع على تقارير المهندسين', to: '/reports', icon: FileText, tone: 'violet' },
  ],
  field_team: [
    { title: 'المهام الميدانية', description: 'تابع مهامك الحالية', to: '/field-tasks', icon: CheckCircle2, tone: 'amber' },
    { title: 'المشاريع', description: 'تابع أعمال إعادة البناء', to: '/projects', icon: FolderPlus, tone: 'green' },
  ],
  donor: [
    { title: 'المشاريع', description: 'استكشف المبادرات النشطة', to: '/projects', icon: FolderPlus, tone: 'amber' },
    { title: 'الشفافية المفتوحة', description: 'راجع أثر التمويل', to: '/transparency', icon: Eye, tone: 'blue' },
  ],
  admin: [
    { title: 'ملخص المؤشرات', description: 'العودة إلى لوحة المتابعة', to: '/summary', icon: BarChart3, tone: 'amber' },
    { title: 'سجل التدقيق', description: 'راجع نشاط المنصة', to: '/audit-log', icon: ShieldCheck, tone: 'green' },
    { title: 'المساعد الذكي', description: 'اسأل عن بيانات المنصة', to: '#assistant', icon: Sparkles, tone: 'violet' },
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
  { ...cardStyles[2], key: 'field_tasks_count' as const, label: 'المهام الميدانية', unit: '', detail: 'المهام المسندة إلى حسابك', icon: CheckCircle2 },
  { ...cardStyles[1], key: 'hazards_active' as const, label: 'المخاطر الأمنية', unit: '', detail: 'المخاطر التي لم تُزل بعد', icon: ShieldCheck },
];

type Card = typeof templates[number] & { value?: number; trend: string };
type TaskCounts = Record<'pending' | 'in_progress' | 'completed', number>;

function useDashboard(role: UserRole, userId?: string) {
  const [metrics, setMetrics] = useState<Dashboard>();
  const [tasks, setTasks] = useState<TaskCounts>();
  const connected = role === 'engineer';
  const [syncedAt, setSyncedAt] = useState<Date>();

  const [revision, setRevision] = useState(0);
  const [loadedRevision, setLoadedRevision] = useState(-1);
  const loading = connected && loadedRevision !== revision;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!connected || !userId) return;
    let active = true;
    Promise.allSettled([getDashboard(), getFieldTasks(userId)]).then(([summary, field]) => {
      if (!active) return;
      if (summary.status === 'fulfilled') {
        setMetrics(summary.value);
        setSyncedAt(new Date());
      }
      if (field.status === 'fulfilled') {
        const counts = { pending: 0, in_progress: 0, completed: 0 };
        for (const row of field.value) counts[row.status]++;
        setTasks(counts);
      } else {
        setTasks(undefined);
      }
      setFailed(summary.status === 'rejected' || field.status === 'rejected');
      setLoadedRevision(revision);
    });
    return () => { active = false; };
  }, [connected, userId, revision]);

  const kpis: Card[] = templates.filter(card => visibleMetrics[role].includes(card.key)).map(card => {
    let value = connected ? metrics?.[card.key] : undefined;
    let unit = card.unit;
    let detail = card.detail;
    let trend = '';
    if (connected && card.key === 'field_tasks_count' && tasks) {
      value = tasks.pending + tasks.in_progress + tasks.completed;
      trend = 'المسندة إليك · بانتظار التنفيذ ' + tasks.pending;
      detail = 'قيد التنفيذ ' + tasks.in_progress + ' · مكتملة ' + tasks.completed;
    }
    if (card.key === 'estimated_budget' && value !== undefined) {
      if (value >= 1e9) value /= 1e9;
      else unit = 'دولار';
    }
    return { ...card, value, unit, detail, trend };
  });

  return { kpis, connected, syncedAt, metrics, tasks, loading, failed, refresh: () => setRevision(n => n + 1) };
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
   Sub-components
   ============================================================ */
function KpiCard({ kpi, shouldReduceMotion, metrics, tasks }: {
  kpi: Card;
  shouldReduceMotion: boolean;
  metrics?: Dashboard;
  tasks?: TaskCounts;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const Icon = kpi.icon;
  const damage = metrics?.damage_distribution;
  const breakdown: [string, number][] = kpi.key === 'total_damage' && damage
    ? [['ضرر طفيف', damage.minor], ['ضرر كبير', damage.major], ['مدمّر', damage.destroyed]]
    : kpi.key === 'field_tasks_count' && tasks
      ? [['بانتظار التنفيذ', tasks.pending], ['قيد التنفيذ', tasks.in_progress], ['مكتملة', tasks.completed]]
      : [];
  const total = breakdown.reduce((sum, [, count]) => sum + count, 0);
  const value = kpi.value === undefined ? '—' : kpi.value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  return (
    <motion.div data-metric={kpi.key} variants={itemVariants} className="metric-tile">
      <button className="kpi-card" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <span className="metric-icon"><Icon size={23} /></span>
        <span className="metric-label">{kpi.label}</span>
        <ArrowUpLeft className="metric-arrow" size={18} />
        <span className="metric-number">
          <b dir="ltr">{kpi.value === undefined || shouldReduceMotion ? value : (
            <CountUp decimals={Number.isInteger(kpi.value) ? 0 : 2} end={kpi.value} duration={0.9} separator="," />
          )}</b>
          {kpi.value !== undefined && <span>{kpi.unit}</span>}
        </span>
        <span className="metric-caption">{kpi.value === undefined ? 'البيانات غير متاحة' : kpi.trend || kpi.detail}</span>
      </button>
      <dialog ref={dialog} className="metric-dialog m-auto bg-white p-6 text-ink" aria-labelledby={kpi.key + '-heading'}>
        <div className="flex items-center gap-3">
          <span className="metric-icon"><Icon size={22} /></span>
          <h2 id={kpi.key + '-heading'} className="flex-1">{kpi.label}</h2>
          <button type="button" className="rounded-full bg-canvas p-2" aria-label="إغلاق" onClick={() => dialog.current?.close()}><X size={18} /></button>
        </div>
        <p className="my-4 text-2xl font-bold">{kpi.value === undefined ? 'البيانات غير متاحة' : value + ' ' + kpi.unit}</p>
        <p className="text-sm text-muted">{kpi.detail}</p>
        {breakdown.map(([label, count]) => (
          <div className="mt-4" key={label}>
            <div className="flex justify-between text-sm"><span>{label}</span><b>{count.toLocaleString()}</b></div>
            <progress aria-label={label} className="w-full" max={total || 1} value={count} />
          </div>
        ))}
      </dialog>
    </motion.div>
  );
}

/* ============================================================
   Main Component
   ============================================================ */
export default function DashboardPage({ userRole }: DashboardPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const actions = actionsByRole[userRole];
  const { user, displayName } = useAuth();
  const { kpis, connected, syncedAt, metrics, tasks, loading, failed, refresh } = useDashboard(userRole, user?.id);
  const lastSyncTime = syncedAt ? syncFormatter.format(syncedAt) : '—';
  const [notifications, setNotifications] = useState<Notice[]>([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const activityLabels: Record<string, string> = {
    field_task_completed: 'اكتملت مهمة ميدانية',
    project_created: 'مشروع جديد',
    analysis_needed: 'طلب تحليل أضرار',
    damage_report_received: 'تقرير أضرار جديد',
  };
  const recentActivity = notifications.filter(row => !unreadOnly || !row.is_read).slice(0, 3).map(row => ({
    id: row.id,
    title: activityLabels[row.notification_type] ?? 'إشعار جديد',
    detail: row.message_content,
    time: new Date(row.created_at).toLocaleString('ar-SY'),
    tone: /hazard|revision|budget/.test(row.notification_type) ? 'amber'
      : /approved|completed/.test(row.notification_type) ? 'green' : 'blue',
  }));

  return (
    <MainLayout userRole={userRole} onNotifications={connected ? setNotifications : undefined}>
      <motion.div
        className="dashboard-premium space-y-6"
        initial={shouldReduceMotion ? false : 'hidden'}
        animate="visible"
        variants={sectionVariants}
      >
        {/* ============ HERO ============ */}
        <motion.section variants={sectionVariants} className="page-banner">
          <div className="hero-copy">
            <div className="hero-date"><CalendarDays size={16} /> {currentDate}</div>
            <h1>مرحباً، <bdi>{displayName}</bdi></h1>
            <p>{connected ? 'تابع مؤشرات التعافي ومهامك الميدانية من مكان واحد.' : 'هذه اللوحة للعرض فقط، ولا تتصل بالبيانات المباشرة.'}</p>
            <a href="#assistant" className="hero-assistant"><Sparkles size={17} /> اسأل إعمار الذكي <ArrowLeft size={16} /></a>
          </div>
        </motion.section>

        {/* ============ KPIs ============ */}
        <section aria-label="المؤشرات الرئيسية">
          <div className="dashboard-section-title">
            <h2>مؤشرات التعافي</h2>
            {connected && <button type="button" onClick={refresh} disabled={loading} className="metrics-refresh">
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              {loading ? 'جارٍ التحديث' : 'تحديث المؤشرات'}
            </button>}
          </div>
          {connected && failed && <p role="alert" className="mb-3 text-sm text-negative">تعذّر تحديث بعض المؤشرات. حاول مجدداً.</p>}
          <motion.div
            className="metrics-grid"
            variants={staggerVariants}
            initial="hidden"
            animate="visible"
          >
            {kpis.map(kpi => (
              <KpiCard
                key={kpi.label}
                kpi={kpi}
                metrics={metrics}
                tasks={tasks}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </motion.div>
        </section>

        {/* ============ QUICK ACTIONS ============ */}
        <section aria-labelledby="quick-actions-title">
          <div className="dashboard-section-title">
            <h2 id="quick-actions-title">إجراءات سريعة</h2>
          </div>

          <motion.div
            className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${actions.length === 3 ? "md:grid-cols-3" : ""}`}
            variants={staggerVariants}
            initial="hidden"
            animate="visible"
          >
            {actions.map((action) => (
              <motion.div key={action.title} variants={itemVariants}>
                <Link
                  to={action.to}
                  reloadDocument={action.to.startsWith('#')}
                  data-tone={action.tone}
                  className="action-card group flex min-h-[98px] items-center gap-4 p-4"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[15px] bg-brand-soft shadow-sm ring-1 ring-[#E5D5BF] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                    <action.icon className="h-5 w-5 text-brand" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-ink">{action.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-muted">{action.description}</p>
                  </div>
                  <ArrowUpLeft className="h-4 w-4 shrink-0 text-muted transition-transform duration-300 group-hover:-translate-x-1 group-hover:-translate-y-1" />
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ============ ASSISTANT + ACTIVITY ============ */}
        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          <motion.article
            id="assistant"
            aria-label="مساعد إعمار الذكي"
            variants={sectionVariants}
            className="min-w-0 scroll-mt-24 xl:col-span-7"
          >
            <AIAssistantWidget key={user?.id} userId={user?.id} engineer={connected} />
          </motion.article>

          <div className="min-w-0 space-y-5 xl:col-span-5">
            <motion.article
              variants={sectionVariants}
              className="emaar-card p-5"
              aria-labelledby="recent-activity-title"
            >
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-wide text-muted">ما يحدث الآن</p>
                  <h2 id="recent-activity-title" className="mt-1 text-lg font-bold text-ink">
                    النشاط الأخير
                  </h2>
                </div>
                {connected && <button type="button" className="activity-toggle" aria-pressed={unreadOnly}
                  onClick={() => setUnreadOnly(value => !value)}>غير المقروءة</button>}
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Activity className="h-[18px] w-[18px]" />
                </div>
              </div>

              <motion.ol
                className="dashboard-timeline relative m-0 list-none space-y-5 p-0"
                variants={staggerVariants}
                initial={shouldReduceMotion ? false : 'hidden'}
                animate="visible"
              >
                {connected && !recentActivity.length && <li className="bg-white text-sm text-muted">{unreadOnly ? 'لا توجد إشعارات غير مقروءة.' : 'لا يوجد نشاط حديث.'}</li>}
                {!connected && <li className="text-sm text-muted">النشاط المباشر غير متصل لهذا الدور.</li>}
                {connected && recentActivity.map((item) => {
                  const toneClasses: Record<string, string> = {
                    green: 'bg-[#009579]',
                    amber: 'bg-[#D4A05A]',
                    blue: 'bg-[#3374dd]',
                  };
                  return (
                    <motion.li
                      key={item.id}
                      variants={itemVariants}
                      className="relative flex gap-3"
                    >
                      <div className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-[3px] border-white bg-brand-soft shadow-sm">
                        <span className={`h-2 w-2 rounded-full ${toneClasses[item.tone]}`} />
                      </div>
                      <div className="min-w-0 flex-1 pb-1">
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                          <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                          <span className="shrink-0 text-[10px] text-muted">{item.time}</span>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-muted">{item.detail}</p>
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
                className="group mt-4 inline-flex items-center gap-1.5 border-t border-line pt-3 text-xs font-bold text-brand transition hover:text-brand-deep"
              >
                استعرض المزيد
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
              </Link>
            </motion.article>

            <motion.article
              variants={sectionVariants}
              className="emaar-card flex items-center justify-between gap-4 p-5"
              aria-label="حالة النظام"
            >
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-brand-soft text-brand">
                  <BellRing className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-ink">حالة النظام</h2>
                  <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                    <span className="dashboard-status-pulse h-2 w-2 rounded-full bg-[#009579]" />
                    {connected && failed ? 'تحديث غير مكتمل' : syncedAt ? 'تمت المزامنة' : '—'}
                  </p>
                </div>
              </div>
              <div className="text-left">
                <p className="text-[10px] text-muted">آخر مزامنة</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-brand">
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
