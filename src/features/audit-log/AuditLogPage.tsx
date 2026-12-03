import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowLeftRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  Filter,
  History,
  Search,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface AuditLogPageProps {
  userRole: UserRole;
}

interface AuditLogEntry {
  id: number;
  user: string;
  role: string;
  action: string;
  entity: string;
  before: string;
  after: string;
  timestamp: string;
}

const auditLogs: AuditLogEntry[] = [
  { id: 1, user: 'أحمد الخطيب', role: 'موظف إدارة النظام', action: 'اعتماد تقييم', entity: 'تقييم #5521', before: 'قيد المراجعة', after: 'معتمد', timestamp: '2026-02-10 14:32:15' },
  { id: 2, user: 'سارة محمود', role: 'مهندس مدني', action: 'رفع صور', entity: 'صور حلب - الجلوم', before: 'لا توجد', after: '2 صورة', timestamp: '2026-02-10 13:45:00' },
  { id: 3, user: 'خالد العلي', role: 'موظف إدارة النظام', action: 'تعديل أسعار', entity: 'أسمنت', before: '80 $', after: '85 $', timestamp: '2026-02-10 11:20:30' },
  { id: 4, user: 'ليلى حسن', role: 'جهة مانحة', action: 'تصدير تقرير', entity: 'تقرير ROI', before: 'لا يوجد', after: 'PDF', timestamp: '2026-02-10 10:15:00' },
  { id: 5, user: 'أحمد الخطيب', role: 'موظف إدارة النظام', action: 'اعتماد خطة أولويات', entity: 'خطة حلب', before: 'مسودة', after: 'معتمدة', timestamp: '2026-02-09 16:50:00' },
  { id: 6, user: 'يوسف إبراهيم', role: 'فريق ميداني', action: 'تحديث مهمة', entity: 'FT-001', before: 'بانتظار التنفيذ', after: 'مكتملة', timestamp: '2026-02-09 15:30:00' },
  { id: 7, user: 'نور الهدى', role: 'مهندس مدني', action: 'تعديل تقييم', entity: 'تقييم #5523', before: 'مدمر', after: 'متضرر كبير', timestamp: '2026-02-09 12:00:00' },
];

const actionStyles: Record<string, { badge: string; icon: typeof BadgeCheck; accent: string }> = {
  'اعتماد تقييم': {
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: BadgeCheck,
    accent: 'bg-emerald-500 ring-emerald-100',
  },
  'رفع صور': {
    badge: 'border-blue-200 bg-blue-50 text-blue-700',
    icon: Upload,
    accent: 'bg-blue-500 ring-blue-100',
  },
  'تعديل أسعار': {
    badge: 'border-amber-200 bg-amber-50 text-amber-700',
    icon: CircleDollarSign,
    accent: 'bg-amber-500 ring-amber-100',
  },
  'تصدير تقرير': {
    badge: 'border-violet-200 bg-violet-50 text-violet-700',
    icon: FileCheck2,
    accent: 'bg-violet-500 ring-violet-100',
  },
  'اعتماد خطة أولويات': {
    badge: 'border-teal-200 bg-teal-50 text-teal-700',
    icon: ClipboardCheck,
    accent: 'bg-teal-500 ring-teal-100',
  },
  'تحديث مهمة': {
    badge: 'border-orange-200 bg-orange-50 text-orange-700',
    icon: CheckCircle2,
    accent: 'bg-orange-500 ring-orange-100',
  },
  'تعديل تقييم': {
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
    icon: ArrowLeftRight,
    accent: 'bg-rose-500 ring-rose-100',
  },
};

const actionFilters = [...new Set(auditLogs.map((entry) => entry.action))];
const timestampFormatter = new Intl.DateTimeFormat('ar-SY', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatTimestamp(timestamp: string) {
  return timestampFormatter.format(new Date(timestamp.replace(' ', 'T')));
}

function TimelineEntry({ entry, index, reduceMotion }: {
  entry: AuditLogEntry;
  index: number;
  reduceMotion: boolean;
}) {
  const style = actionStyles[entry.action] ?? {
    badge: 'border-slate-200 bg-slate-50 text-slate-700',
    icon: Activity,
    accent: 'bg-slate-400 ring-slate-100',
  };
  const ActionIcon = style.icon;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, x: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: reduceMotion ? 0 : -10 }}
      transition={{ duration: reduceMotion ? 0 : 0.32, delay: reduceMotion ? 0 : Math.min(index * 0.055, 0.3) }}
      className="relative pr-12"
    >
      <span className={`absolute right-[13px] top-5 z-10 h-3 w-3 rounded-full ring-4 ${style.accent}`} />
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:border-amber-200 hover:shadow-[0_14px_36px_-24px_rgba(27,42,74,0.38)] sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5C4033] to-[#3E2A20] text-sm font-extrabold text-white shadow-sm">
              {entry.user.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="font-extrabold text-slate-800">{entry.user}</h3>
                <span className="text-xs text-slate-400">{entry.role}</span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                <time dateTime={entry.timestamp.replace(' ', 'T')}>{formatTimestamp(entry.timestamp)}</time>
              </p>
            </div>
          </div>
          <span className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${style.badge}`}>
            <ActionIcon className="h-3.5 w-3.5" />
            {entry.action}
          </span>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">العنصر المتأثر</p>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{entry.entity}</span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
            <div className="rounded-xl border border-rose-100 bg-rose-50/60 px-3 py-2.5">
              <p className="mb-1 text-[10px] font-bold text-rose-500">قبل التغيير</p>
              <p className="text-sm font-semibold text-slate-700">{entry.before}</p>
            </div>
            <ArrowLeftRight className="mx-auto hidden h-4 w-4 text-slate-300 sm:block" />
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2.5">
              <p className="mb-1 text-[10px] font-bold text-emerald-600">بعد التغيير</p>
              <p className="text-sm font-bold text-slate-800">{entry.after}</p>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export default function AuditLogPage({ userRole }: AuditLogPageProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [visibleCount, setVisibleCount] = useState(5);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const filteredLogs = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('ar');
    return auditLogs.filter((log) => {
      const searchableFields = [log.user, log.role, log.entity, log.action, log.before, log.after];
      const matchesSearch = !query || searchableFields.some((value) => value.toLocaleLowerCase('ar').includes(query));
      const matchesFilter = filterAction === 'all' || log.action === filterAction;
      return matchesSearch && matchesFilter;
    });
  }, [filterAction, searchQuery]);

  const visibleLogs = filteredLogs.slice(0, visibleCount);
  const activeUsers = new Set(auditLogs.map((entry) => entry.user)).size;
  const mostRecentDate = auditLogs[0]?.timestamp.slice(0, 10);
  const latestDayLogs = auditLogs.filter((entry) => entry.timestamp.startsWith(mostRecentDate ?? '')).length;
  const canLoadMore = visibleCount < filteredLogs.length;

  const handleLoadMore = () => {
    if (isLoadingMore || !canLoadMore) return;
    setIsLoadingMore(true);
    window.setTimeout(() => {
      setVisibleCount((count) => count + 5);
      setIsLoadingMore(false);
    }, reduceMotion ? 0 : 550);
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
        <motion.header
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#7B5B4A] p-6 text-white shadow-xl shadow-[#5C4033]/10 sm:p-8"
        >
          <div className="pointer-events-none absolute -left-12 -top-24 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold text-amber-300"><ShieldCheck className="h-4 w-4" /> الحوكمة وسلامة العمليات</p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">سجل التدقيق</h1>
              <p className="mt-2 max-w-xl text-sm leading-7 text-slate-300">سجل واضح ومتسلسل للعمليات الحساسة والتغييرات التي تطرأ على بيانات المنصة.</p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.08] px-4 py-3 backdrop-blur-sm">
                <p className="text-xs text-slate-300">إجمالي العمليات</p>
                <p className="mt-1 text-2xl font-black tabular-nums">{auditLogs.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.08] px-4 py-3 backdrop-blur-sm">
                <p className="text-xs text-slate-300">مستخدمون ضمن السجل</p>
                <p className="mt-1 text-2xl font-black tabular-nums">{activeUsers}</p>
              </div>
            </div>
          </div>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.08 }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          aria-label="ملخص سجل التدقيق"
        >
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div><p className="text-xs text-slate-500">السجلات المطابقة</p><p className="mt-1 text-2xl font-black text-[#5C4033]">{filteredLogs.length}</p></div>
            <span className="rounded-xl bg-amber-50 p-2.5 text-amber-600"><Activity className="h-5 w-5" /></span>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div><p className="text-xs text-slate-500">عمليات أحدث يوم مسجل</p><p className="mt-1 text-2xl font-black text-[#5C4033]">{latestDayLogs}</p></div>
            <span className="rounded-xl bg-blue-50 p-2.5 text-blue-600"><Clock3 className="h-5 w-5" /></span>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div><p className="text-xs text-slate-500">مستخدمون ضمن السجل</p><p className="mt-1 text-2xl font-black text-[#5C4033]">{activeUsers}</p></div>
            <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600"><Users className="h-5 w-5" /></span>
          </div>
        </motion.section>

        <section aria-label="أدوات البحث والتصفية" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <motion.label
              animate={{
                borderColor: searchQuery ? '#B5654A' : undefined,
                boxShadow: searchQuery ? '0 0 0 4px rgba(181, 101, 74, 0.12)' : undefined,
              }}
              className="relative flex min-h-12 flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 transition-all duration-200 focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-100"
            >
              <Search className="pointer-events-none absolute right-4 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setVisibleCount(5);
                }}
                placeholder="ابحث بالمستخدم أو الإجراء أو العنصر..."
                aria-label="ابحث في سجل التدقيق"
                className="h-full w-full rounded-xl bg-transparent py-3 pe-11 ps-4 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </motion.label>

            <label className="relative flex min-h-12 min-w-56 items-center rounded-xl border border-slate-200 bg-slate-50 transition-all duration-200 hover:border-slate-300 focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-100">
              <span className="pointer-events-none absolute right-3.5 flex items-center gap-2 text-slate-400">
                <Filter className="h-4 w-4" />
                <span className="text-xs font-semibold">تصفية حسب الإجراء</span>
              </span>
              <select
                value={filterAction}
                onChange={(event) => {
                  setFilterAction(event.target.value);
                  setVisibleCount(5);
                }}
                aria-label="تصفية حسب الإجراء"
                className="h-12 w-full cursor-pointer appearance-none rounded-xl bg-transparent py-2 pe-40 ps-9 text-xs font-bold text-slate-700 outline-none"
              >
                <option value="all">كل الإجراءات</option>
                {actionFilters.map((action) => <option key={action} value={action}>{action}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            </label>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
            <span>السجل مرتب من الأحدث إلى الأقدم</span>
            <span className="inline-flex items-center gap-1.5"><History className="h-3.5 w-3.5" />{filteredLogs.length} نتيجة</span>
          </div>
        </section>

        <section aria-label="التسلسل الزمني للعمليات" className="relative">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-amber-700">تسلسل زمني موثّق</p>
              <h2 className="mt-1 text-xl font-black text-slate-800">آخر العمليات</h2>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500">عرض {visibleLogs.length} من {filteredLogs.length}</span>
          </div>

          {visibleLogs.length ? (
            <div className="relative space-y-4">
              <div aria-hidden="true" className="absolute bottom-5 right-[19px] top-5 w-px bg-gradient-to-b from-amber-300 via-slate-200 to-slate-100" />
              <AnimatePresence mode="popLayout" initial={false}>
                {visibleLogs.map((entry, index) => (
                  <TimelineEntry key={entry.id} entry={entry} index={index} reduceMotion={reduceMotion} />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"
            >
              <ShieldCheck className="mx-auto mb-3 h-11 w-11 text-slate-300" />
              <p className="font-bold text-slate-600">لا توجد سجلات مطابقة</p>
              <p className="mt-1 text-sm text-slate-400">غيّر عبارة البحث أو اختر إجراءً آخر.</p>
            </motion.div>
          )}

          {canLoadMore && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-wait disabled:opacity-70"
              >
                {isLoadingMore ? (
                  <>
                    <motion.span
                      aria-hidden="true"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.8, ease: 'linear', repeat: Infinity }}
                      className="h-4 w-4 rounded-full border-2 border-amber-600/25 border-t-amber-600"
                    />
                    جارٍ تحميل السجلات...
                  </>
                ) : (
                  <>تحميل المزيد <ChevronDown className="h-4 w-4" /></>
                )}
              </button>
            </div>
          )}
        </section>
      </motion.div>
    </MainLayout>
  );
}
