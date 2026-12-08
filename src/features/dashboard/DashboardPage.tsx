import { Link } from 'react-router-dom';
import { useCountUp } from 'react-countup';
import { motion, useReducedMotion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { useRef } from 'react';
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
  MessageCircle,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import MapView from '../../components/map/MapView';
import type { UserRole } from '../../types/user.types';

interface DashboardPageProps {
  userRole: UserRole;
}

interface DashboardAction {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
  tone: string;
}

const now = new Date();
const currentDate = new Intl.DateTimeFormat('ar-SY', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(now);
const lastSyncTime = new Intl.DateTimeFormat('ar-SY', {
  hour: 'numeric',
  minute: '2-digit',
}).format(now);

const kpis = [
  {
    label: 'الأضرار المقيّمة',
    value: 108,
    unit: 'مليار دولار',
    icon: Building2,
    detail: 'إجمالي الأضرار الموثّقة',
    iconTone: 'bg-[#F5EFE7] text-[#874035]',
  },
  {
    label: 'المناطق المتضررة',
    value: 1247,
    unit: 'منطقة',
    icon: MapPin,
    detail: 'ضمن 14 محافظة',
    iconTone: 'bg-[#F5EFE7] text-[#4F341F]',
  },
  {
    label: 'المشاريع النشطة',
    value: 86,
    unit: 'مشروعاً',
    icon: HardHat,
    detail: 'جهود إعادة البناء مستمرة',
    iconTone: 'bg-[#F5EFE7] text-[#4D5938]',
  },
  {
    label: 'الميزانية المقدّرة',
    value: 216,
    unit: 'مليار دولار',
    icon: Wallet,
    detail: 'تقدير الاحتياج الإجمالي',
    iconTone: 'bg-[#F5EFE7] text-[#4A6372]',
  },
];

const actionsByRole: Record<UserRole, DashboardAction[]> = {
  engineer: [
    { title: 'تحليل جديد', description: 'ابدأ تقييماً للأضرار', to: '/damage-analysis', icon: ScanSearch, tone: 'action-amber' },
    { title: 'مراجعة التقييمات', description: 'اعتمد النتائج المعلّقة', to: '/pending-reviews', icon: CheckCircle2, tone: 'action-green' },
    { title: 'أسعار المواد', description: 'راجع كلفة مواد البناء', to: '/material-prices', icon: Calculator, tone: 'action-blue' },
    { title: 'الخريطة التفاعلية', description: 'استكشف بيانات المناطق', to: '/map', icon: MapPinned, tone: 'action-violet' },
  ],
  gov_employee: [
    { title: 'إضافة مشروع', description: 'استعرض وأدر المشاريع', to: '/projects', icon: FolderPlus, tone: 'action-amber' },
    { title: 'ترتيب الأولويات', description: 'حدّد الاحتياج الأهم', to: '/priorities', icon: ListOrdered, tone: 'action-green' },
    { title: 'تقدير التكاليف', description: 'راجع تقديرات الميزانية', to: '/costs', icon: Calculator, tone: 'action-blue' },
    { title: 'عرض التقارير', description: 'اطّلع على ملخص الأداء', to: '/reports', icon: FileText, tone: 'action-violet' },
  ],
  field_team: [
    { title: 'المهام الميدانية', description: 'تابع مهامك الحالية', to: '/field-tasks', icon: CheckCircle2, tone: 'action-amber' },
    { title: 'المشاريع', description: 'تابع أعمال إعادة البناء', to: '/projects', icon: FolderPlus, tone: 'action-green' },
    { title: 'الخريطة التفاعلية', description: 'استكشف المواقع القريبة', to: '/map', icon: MapPinned, tone: 'action-blue' },
    { title: 'المساعد الذكي', description: 'اسأل عن بيانات المنصة', to: '/assistant', icon: Sparkles, tone: 'action-violet' },
  ],
  donor: [
    { title: 'المشاريع', description: 'استكشف المبادرات النشطة', to: '/projects', icon: FolderPlus, tone: 'action-amber' },
    { title: 'عرض التقارير', description: 'تابع نتائج العمل', to: '/reports', icon: FileText, tone: 'action-green' },
    { title: 'الشفافية المفتوحة', description: 'راجع أثر التمويل', to: '/transparency', icon: Eye, tone: 'action-blue' },
    { title: 'الخريطة التفاعلية', description: 'استكشف الاحتياجات', to: '/map', icon: MapPinned, tone: 'action-violet' },
  ],
  admin: [
    { title: 'ملخص المؤشرات', description: 'العودة إلى لوحة المتابعة', to: '/dashboard', icon: BarChart3, tone: 'action-amber' },
    { title: 'سجل التدقيق', description: 'راجع نشاط المنصة', to: '/audit-log', icon: ShieldCheck, tone: 'action-green' },
    { title: 'الخريطة التفاعلية', description: 'استكشف بيانات المناطق', to: '/map', icon: MapPinned, tone: 'action-blue' },
    { title: 'المساعد الذكي', description: 'اسأل عن بيانات المنصة', to: '/assistant', icon: Sparkles, tone: 'action-violet' },
  ],
};

const recentActivity = [
  {
    title: 'تم اعتماد تقييم أضرار جديد',
    detail: 'حي الجلوم، حلب · 24 مبنى',
    time: 'قبل 12 دقيقة',
    icon: CheckCircle2,
    tone: 'activity-green',
  },
  {
    title: 'تحديث ميداني للمشروع',
    detail: 'إعادة تأهيل مدرسة الجلوم',
    time: 'قبل 45 دقيقة',
    icon: HardHat,
    tone: 'activity-amber',
  },
  {
    title: 'تمت إضافة مهمة ميدانية',
    detail: 'مشفى دوما الوطني · ريف دمشق',
    time: 'قبل ساعتين',
    icon: MapPin,
    tone: 'activity-blue',
  },
];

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

const dashboardStyles = `
  .dashboard-premium {
    font-family: 'Tajawal', sans-serif;
  }

  .dashboard-premium h1,
  .dashboard-premium h2,
  .dashboard-premium h3 {
    font-family: 'Cairo', 'Tajawal', sans-serif;
  }

  .dashboard-kpi-premium {
    box-shadow: 0 8px 26px rgb(77 89 56 / 5%);
    transition: transform 220ms ease, box-shadow 220ms ease;
  }

  .dashboard-kpi-premium:hover {
    box-shadow: 0 18px 42px rgb(77 89 56 / 13%), 0 0 24px rgb(181 101 74 / 7%);
    transform: translateY(-5px);
  }

  .dashboard-kpi-premium::after {
    position: absolute;
    inset: auto 0 0;
    height: 3px;
    background: linear-gradient(90deg, transparent, #7A8B5A, transparent);
    content: '';
    opacity: 0;
    transition: opacity 220ms ease;
  }

  .dashboard-kpi-premium:hover::after {
    opacity: 1;
  }

  .dashboard-action {
    transition: transform 180ms ease, box-shadow 180ms ease;
  }

  .dashboard-action:hover {
    box-shadow: 0 14px 28px rgb(77 89 56 / 10%);
    transform: translateY(-2px);
  }

  .action-amber {
    background: linear-gradient(135deg, #FAF6F0, #FFFFFF 78%);
  }

  .action-amber > div:first-child {
    color: #8D6032;
  }

  .action-green {
    background: linear-gradient(135deg, #F5EFE7, #FFFFFF 78%);
  }

  .action-green > div:first-child {
    color: #4D5938;
  }

  .action-blue {
    background: linear-gradient(135deg, #FAF6F0, #FFFFFF 78%);
  }

  .action-blue > div:first-child {
    color: #4A6372;
  }

  .action-violet {
    background: linear-gradient(135deg, #FAF6F0, #FFFFFF 78%);
  }

  .action-violet > div:first-child {
    color: #4A6372;
  }

  .dashboard-timeline::before {
    position: absolute;
    top: 12px;
    right: 15px;
    bottom: 20px;
    width: 1px;
    background: linear-gradient(#F5EFE7 70%, transparent);
    content: '';
  }

  .activity-green {
    background: #647246;
  }

  .activity-amber {
    background: #D4A05A;
  }

  .activity-blue {
    background: #5A7888;
  }

  .dashboard-status-pulse {
    animation: dashboard-pulse 1.8s ease-out infinite;
  }

  .dashboard-chat-ring {
    animation: dashboard-chat-pulse 2.2s ease-out infinite;
  }

  @keyframes dashboard-pulse {
    0%, 100% { box-shadow: 0 0 0 0 rgb(100 114 70 / 40%); }
    55% { box-shadow: 0 0 0 7px rgb(100 114 70 / 0%); }
  }

  @keyframes dashboard-chat-pulse {
    0% { opacity: .65; transform: scale(.85); }
    75%, 100% { opacity: 0; transform: scale(1.55); }
  }

  @media (prefers-reduced-motion: reduce) {
    .dashboard-status-pulse,
    .dashboard-chat-ring {
      animation: none;
    }

    .dashboard-kpi-premium,
    .dashboard-action {
      transition: none;
    }
  }
`;

function AnimatedCount({ end, duration }: { end: number; duration: number }) {
  const ref = useRef<HTMLSpanElement>(null!);
  useCountUp({ ref, end, duration, separator: ',' });

  return <span ref={ref}>0</span>;
}

export default function DashboardPage({ userRole }: DashboardPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const actions = actionsByRole[userRole];

  return (
    <MainLayout userRole={userRole}>
      <style>{dashboardStyles}</style>
      <motion.div
        className="dashboard-premium space-y-6"
        initial={shouldReduceMotion ? false : 'hidden'}
        animate="visible"
        variants={sectionVariants}
      >
        <motion.section
          variants={sectionVariants}
          className="dashboard-hero relative overflow-hidden px-6 py-7 text-white sm:px-9 sm:py-9"
        >
          <div className="pointer-events-none absolute -left-12 -top-24 h-72 w-72 rounded-full border border-white/10 bg-white/[0.03]"></div>
          <div className="pointer-events-none absolute -left-2 top-0 h-56 w-56 rounded-full border border-white/[0.07]"></div>
          <div className="relative z-10 flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E5D9CC] bg-white/60 px-3 py-1.5 text-xs text-[#6B5B4A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#91A66E] shadow-[0_0_10px_#91A66E]"></span>
                مساحة إعمار · لوحة المتابعة
              </div>
              <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                مرحباً، أحمد <span aria-hidden="true">👋</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-[#6B5B4A] sm:text-base">
                هنا تبدأ الخطوة التالية نحو إعادة البناء — إليك آخر مستجدات العمل اليوم.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 self-start rounded-xl border border-[#E5D9CC] bg-white/70 px-4 py-3 text-sm text-[#6B5B4A] shadow-sm md:self-auto">
              <CalendarDays className="h-[18px] w-[18px] text-[#9D533E]" />
              <span>{currentDate}</span>
            </div>
          </div>
        </motion.section>

        <section aria-label="المؤشرات الرئيسية">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#7B5B4A]">الصورة العامة</p>
              <h2 className="dashboard-heading mt-1 text-xl font-bold text-[#3E2A20]">مؤشرات التعافي</h2>
            </div>
            <span className="hidden text-xs text-[#7B5B4A] sm:inline">ملخص وطني</span>
          </div>
          <motion.div
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4"
            variants={staggerVariants}
            initial="hidden"
            animate="visible"
          >
            {kpis.map((kpi) => (
              <motion.article
                key={kpi.label}
                variants={itemVariants}
                className={`dashboard-kpi dashboard-kpi-premium relative overflow-hidden bg-white`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#7B5B4A]">{kpi.label}</p>
                    <div className="mt-3 flex items-baseline gap-2">
                      <p className="text-3xl font-bold tracking-tight text-[#3E2A20]">
                        <AnimatedCount
                          end={kpi.value}
                          duration={shouldReduceMotion ? 0 : 1.8}
                        />
                      </p>
                      <span className="text-xs text-[#7B5B4A]">{kpi.unit}</span>
                    </div>
                  </div>
                  <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-full shadow-sm ring-1 ring-white/70 ${kpi.iconTone}`}>
                    <kpi.icon className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-4 border-t border-[#3E2A20]/[0.07] pt-3 text-xs text-[#7B5B4A]">{kpi.detail}</p>
              </motion.article>
            ))}
          </motion.div>
        </section>

        <section aria-labelledby="quick-actions-title">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#7B5B4A]">ابدأ الآن</p>
              <h2 id="quick-actions-title" className="mt-1 text-xl font-bold text-[#3E2A20]">إجراءات سريعة</h2>
            </div>
            <span className="hidden text-xs text-[#7B5B4A] sm:inline">اختصارات لمساحة عملك</span>
          </div>
          <motion.div
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4"
            variants={staggerVariants}
            initial="hidden"
            animate="visible"
          >
            {actions.map((action) => (
              <motion.div
                key={action.title}
                variants={itemVariants}
                whileHover={shouldReduceMotion ? undefined : { scale: 1.025, y: -3 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
              >
                <Link
                  to={action.to}
                  className={`dashboard-action flex min-h-[112px] items-center gap-4 rounded-2xl border border-white/80 p-4 ${action.tone}`}
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[15px] bg-white/70 shadow-sm ring-1 ring-white/80">
                    <action.icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-[#3E2A20]">{action.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-[#7B5B4A]">{action.description}</p>
                  </div>
                  <ArrowUpLeft className="h-4 w-4 shrink-0 text-[#7B5B4A]" />
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          <motion.article
            variants={sectionVariants}
            className="dashboard-map-card p-4 sm:p-5 xl:col-span-7"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#FAF6F0] text-[#4D5938]">
                    <MapPinned className="h-4 w-4" />
                  </div>
                  <h2 className="text-lg font-bold text-[#3E2A20]">صورة الأضرار على الخريطة</h2>
                </div>
                <p className="mt-1 text-xs text-[#7B5B4A]">توزيع جغرافي يضع الاحتياج في سياقه</p>
              </div>
              <Link
                to="/map"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-[#4D5938] transition hover:bg-[#FAF6F0]"
              >
                عرض التفاصيل
                <ArrowUpLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="h-[400px] rounded-xl overflow-hidden">
              <MapView />
            </div>
          </motion.article>

          <div className="space-y-5 xl:col-span-5">
            <motion.article
              variants={sectionVariants}
              className="dashboard-map-card p-5"
              aria-labelledby="recent-activity-title"
            >
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-wide text-[#7B5B4A]">ما يحدث الآن</p>
                  <h2 id="recent-activity-title" className="mt-1 text-lg font-bold text-[#3E2A20]">النشاط الأخير</h2>
                </div>
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#FAF6F0] text-[#4D5938]">
                  <Activity className="h-[18px] w-[18px]" />
                </div>
              </div>

              <motion.ol
                className="dashboard-timeline relative m-0 list-none space-y-5 p-0"
                variants={staggerVariants}
                initial={shouldReduceMotion ? false : 'hidden'}
                animate="visible"
              >
                {recentActivity.map((item) => (
                  <motion.li key={item.title} variants={itemVariants} className="relative flex gap-3">
                    <div className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-[3px] border-white bg-[#FAF6F0] text-[#4D5938] shadow-sm">
                      <span className={`h-2 w-2 rounded-full ${item.tone}`}></span>
                    </div>
                    <div className="min-w-0 flex-1 pb-1">
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                        <h3 className="text-sm font-bold text-[#4D5938]">{item.title}</h3>
                        <span className="shrink-0 text-[10px] text-[#7B5B4A]">{item.time}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#7B5B4A]">{item.detail}</p>
                    </div>
                  </motion.li>
                ))}
              </motion.ol>

              <Link
                to={userRole === 'engineer' ? '/pending-reviews' : userRole === 'field_team' ? '/field-tasks' : '/projects'}
                className="mt-4 inline-flex items-center gap-1.5 border-t border-[#F5EFE7] pt-3 text-xs font-bold text-[#4D5938] transition hover:text-[#5C4033]"
              >
                استعرض المزيد
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </motion.article>

            <motion.article
              variants={sectionVariants}
              className="dashboard-map-card flex items-center justify-between gap-4 p-5"
              aria-label="حالة النظام"
            >
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#F5EFE7] text-[#4D5938]">
                  <BellRing className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#4D5938]">حالة النظام</h2>
                  <p className="mt-1 flex items-center gap-2 text-xs text-[#7B5B4A]">
                    <span className="dashboard-status-pulse h-2 w-2 rounded-full bg-[#647246]"></span>
                    جميع الأنظمة تعمل
                  </p>
                </div>
              </div>
              <div className="text-left">
                <p className="text-[10px] text-[#7B5B4A]">آخر مزامنة</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#4D5938]">
                  <Clock3 className="h-3 w-3" />
                  {lastSyncTime}
                </p>
              </div>
            </motion.article>
          </div>
        </section>
      </motion.div>

      <Link
        to="/assistant"
        aria-label="افتح مساعد إعمار الذكي"
        title="مساعد إعمار الذكي"
        className="fixed bottom-6 left-6 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#D97706] text-white shadow-md ring-4 ring-white/80 transition hover:scale-105 hover:bg-[#B45309]"
      >
        <span className="dashboard-chat-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#647246]"></span>
        <MessageCircle className="h-6 w-6" />
        <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#AE793D]"></span>
      </Link>
    </MainLayout>
  );
}