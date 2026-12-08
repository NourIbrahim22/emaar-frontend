import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarDays,
  CheckCircle,
  CircleCheck,
  FileText,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
  X,
  Eye,
  Image as ImageIcon,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface PendingReviewsPageProps {
  userRole: UserRole;
}

interface GovReport {
  source: 'gov';
  id: number;
  projectName: string;
  location: string;
  budget: number;
  sector: string;
  aiClass: DamageClass;
  confidence: number;
  projectDetails: string;
  govDate: string;
  modelVersion: string;
}

interface FieldReport {
  source: 'field';
  id: number;
  assetId: string;
  location: string;
  aiClass: DamageClass;
  confidence: number;
  fieldNotes: string;
  droneImages: number;
  fieldDate: string;
  fieldTeam: string;
}

type DamageClass = 'no_damage' | 'minor' | 'major' | 'destroyed';
type ReviewReport = GovReport | FieldReport;
type ReviewTab = 'gov' | 'field';
type ModalAction = 'approve' | 'request_modification' | 'reject' | 'reopen' | 'approve_send_gov' | 'reject_reverify';

const initialGovReports: GovReport[] = [
  {
    source: 'gov',
    id: 5521,
    projectName: 'إعادة بناء 200 وحدة سكنية',
    location: 'حي الوعر - حمص',
    budget: 12500000,
    sector: 'سكني',
    aiClass: 'destroyed',
    confidence: 0.52,
    projectDetails: 'إعادة بناء 200 وحدة سكنية متضررة، تشمل الهدم الكامل والبناء الجديد مع توصيلات البنية التحتية.',
    govDate: '2026-02-10 14:30',
    modelVersion: 'damage-siamese@0.3',
  },
  {
    source: 'gov',
    id: 5522,
    projectName: 'تأهيل مستشفى دوما',
    location: 'ريف دمشق - دوما',
    budget: 4800000,
    sector: 'صحي',
    aiClass: 'major',
    confidence: 0.88,
    projectDetails: 'تأهيل المستشفى الوطني في دوما بعد الأضرار التي لحقت به.',
    govDate: '2026-02-10 13:15',
    modelVersion: 'damage-siamese@0.3',
  },
];

const initialFieldReports: FieldReport[] = [
  {
    source: 'field',
    id: 5524,
    assetId: 'BLD-004',
    location: 'حي دوما - ريف دمشق',
    aiClass: 'no_damage',
    confidence: 0.92,
    fieldNotes: 'المبنى سليم، تم التحقق ميدانياً. لا توجد أضرار ظاهرة.',
    droneImages: 3,
    fieldDate: '2026-02-09 11:20',
    fieldTeam: 'فريق دمشق',
  },
  {
    source: 'field',
    id: 5525,
    assetId: 'BLD-005',
    location: 'حي المدينة - إدلب',
    aiClass: 'major',
    confidence: 0.61,
    fieldNotes: 'المبنى يبدو متضرراً جزئياً وليس كبيراً. السقف متصدع لكن الجدران سليمة.',
    droneImages: 5,
    fieldDate: '2026-02-08 09:10',
    fieldTeam: 'فريق إدلب',
  },
  {
    source: 'field',
    id: 5526,
    assetId: 'BLD-006',
    location: 'حي الجلوم - حلب',
    aiClass: 'destroyed',
    confidence: 0.75,
    fieldNotes: 'لا يمكن الوصول للموقع بسبب الألغام. لم نتمكن من التحقق.',
    droneImages: 0,
    fieldDate: '2026-02-07 15:30',
    fieldTeam: 'فريق حلب',
  },
];

const damageLabels: Record<DamageClass, string> = {
  no_damage: 'سليم',
  minor: 'متضرر طفيف',
  major: 'متضرر كبير',
  destroyed: 'مدمر كلياً',
};

const damageStyles: Record<DamageClass, string> = {
  no_damage: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  minor: 'border-amber-200 bg-amber-50 text-amber-700',
  major: 'border-orange-200 bg-orange-50 text-orange-700',
  destroyed: 'border-rose-200 bg-rose-50 text-rose-700',
};

const actionDetails: Record<ModalAction, { title: string; label: string; description: string; requiresReason: boolean }> = {
  approve: {
    title: 'الموافقة على التقرير',
    label: 'موافقة',
    description: 'سيتم اعتماد تقرير الموظف وإزالته من قائمة المراجعة.',
    requiresReason: false,
  },
  request_modification: {
    title: 'طلب تعديل التقرير',
    label: 'طلب تعديل',
    description: 'سيتم إعادة التقرير إلى الجهة المرسلة مع ملاحظاتك.',
    requiresReason: true,
  },
  reject: {
    title: 'رفض التقرير',
    label: 'رفض',
    description: 'سيتم رفض التقرير وإزالته من قائمة المراجعة.',
    requiresReason: true,
  },
  reopen: {
    title: 'إعادة فتح التقييم',
    label: 'إعادة فتح',
    description: 'سيعود التقييم إلى الفريق الميداني للتحقق من جديد.',
    requiresReason: true,
  },
  approve_send_gov: {
    title: 'اعتماد وإرسال للموظف',
    label: 'اعتماد وإرسال',
    description: 'سيتم اعتماد التقييم وإرساله إلى موظف الإدارة للمتابعة.',
    requiresReason: false,
  },
  reject_reverify: {
    title: 'رفض وإعادة التحقق',
    label: 'رفض وإعادة تحقق',
    description: 'سيعاد التقييم إلى الفريق الميداني للتحقق من البيانات.',
    requiresReason: true,
  },
};

const confidenceTone = (confidence: number) => {
  if (confidence >= 0.85) return { fill: 'bg-emerald-500', text: 'text-emerald-700', label: 'مرتفعة' };
  if (confidence >= 0.7) return { fill: 'bg-amber-500', text: 'text-amber-700', label: 'متوسطة' };
  return { fill: 'bg-rose-500', text: 'text-rose-700', label: 'منخفضة' };
};

function formatBudget(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

function ConfidenceBar({ confidence, reduceMotion }: { confidence: number; reduceMotion: boolean }) {
  const tone = confidenceTone(confidence);
  const percent = Math.round(confidence * 100);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">ثقة النموذج</span>
        <span className={`text-xs font-extrabold tabular-nums ${tone.text}`}>{percent}% · {tone.label}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="درجة ثقة النموذج" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: reduceMotion ? 0 : 0.8, ease: 'easeOut' }}
          className={`h-full rounded-full ${tone.fill}`}
        />
      </div>
    </div>
  );
}

function ReviewCard({ report, index, onAction, onVerify, reduceMotion }: {
  report: ReviewReport;
  index: number;
  onAction: (action: ModalAction) => void;
  onVerify: () => void;
  reduceMotion: boolean;
}) {
  const isGovReport = report.source === 'gov';
  const subject = isGovReport ? report.projectName : `تقييم #${report.id}`;
  const date = isGovReport ? report.govDate : report.fieldDate;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.98 }}
      transition={{ duration: reduceMotion ? 0 : 0.32, delay: reduceMotion ? 0 : Math.min(index * 0.06, 0.3) }}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:border-amber-300 hover:shadow-[0_18px_42px_-24px_rgba(27,42,74,0.42)] sm:p-6"
    >
      <span className="absolute inset-x-0 top-0 h-1 origin-right scale-x-0 bg-gradient-to-l from-amber-400 to-orange-500 transition-transform duration-300 group-hover:scale-x-100" />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${isGovReport ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {isGovReport ? <Building2 className="h-5 w-5" /> : <Users className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-bold tracking-[0.14em] text-slate-400">#{report.id} · {isGovReport ? 'تقرير حكومي' : report.assetId}</p>
            <h2 className="text-lg font-extrabold leading-7 text-slate-800">{subject}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-amber-500" />{report.location}</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-slate-400" />{date}</span>
              {isGovReport ? (
                <span>القطاع: {report.sector}</span>
              ) : (
                <span>{report.fieldTeam} · {report.droneImages} صور درون</span>
              )}
            </div>
          </div>
        </div>
        <span className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold ${damageStyles[report.aiClass]}`}>
          <ShieldCheck className="h-3.5 w-3.5" />
          {damageLabels[report.aiClass]}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 rounded-2xl bg-slate-50/80 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <ConfidenceBar confidence={report.confidence} reduceMotion={reduceMotion} />
        {isGovReport && (
          <div className="sm:border-r sm:border-slate-200 sm:pr-5">
            <p className="text-[10px] text-slate-400">الميزانية المقترحة</p>
            <p className="mt-1 text-sm font-extrabold text-[#5C4033]">{formatBudget(report.budget)}</p>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-xl border border-slate-100 bg-white p-4">
        <p className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-500">
          <FileText className="h-3.5 w-3.5 text-slate-400" />
          {isGovReport ? 'تفاصيل المشروع' : 'ملاحظات الفريق الميداني'}
        </p>
        <p className="text-sm leading-6 text-slate-700">{isGovReport ? report.projectDetails : report.fieldNotes}</p>
      </div>

      {isGovReport && (
        <p className="mt-3 text-[11px] text-slate-400">
          إصدار نموذج الذكاء الاصطناعي: <span className="font-mono text-slate-500">{report.modelVersion}</span>
        </p>
      )}

      <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        {isGovReport ? (
          <>
            <motion.button
              type="button"
              onClick={onVerify}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md"
            >
              <Eye className="h-4 w-4" />
              تحقق
            </motion.button>
            <ActionButton action="approve" onClick={() => onAction('approve')} />
            <ActionButton action="request_modification" onClick={() => onAction('request_modification')} />
            <ActionButton action="reject" onClick={() => onAction('reject')} />
          </>
        ) : (
          <>
            <ActionButton action="reopen" onClick={() => onAction('reopen')} />
            <ActionButton action="approve_send_gov" onClick={() => onAction('approve_send_gov')} />
            <ActionButton action="reject_reverify" onClick={() => onAction('reject_reverify')} />
          </>
        )}
      </div>
    </motion.article>
  );
}

function ActionButton({ action, onClick }: { action: ModalAction; onClick: () => void }) {
  const style = {
    approve: { Icon: CheckCircle, className: 'border-emerald-200 bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-emerald-900/15' },
    request_modification: { Icon: RefreshCw, className: 'border-amber-200 bg-amber-500 text-white hover:bg-amber-600 hover:shadow-amber-900/15' },
    reject: { Icon: X, className: 'border-rose-200 bg-rose-600 text-white hover:bg-rose-700 hover:shadow-rose-900/15' },
    reopen: { Icon: RefreshCw, className: 'border-amber-200 bg-amber-500 text-white hover:bg-amber-600 hover:shadow-amber-900/15' },
    approve_send_gov: { Icon: CheckCircle, className: 'border-emerald-200 bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-emerald-900/15' },
    reject_reverify: { Icon: X, className: 'border-rose-200 bg-rose-600 text-white hover:bg-rose-700 hover:shadow-rose-900/15' },
  }[action];
  const { Icon } = style;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold shadow-sm transition-all hover:shadow-md ${style.className}`}
    >
      <Icon className="h-4 w-4" />
      {actionDetails[action].label}
    </motion.button>
  );
}

function ReviewConfirmationModal({ report, action, onClose, onConfirm }: {
  report: ReviewReport;
  action: ModalAction;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const details = actionDetails[action];
  const reportTitle = report.source === 'gov' ? report.projectName : `تقييم #${report.id}`;
  const isRejecting = action === 'reject' || action === 'reject_reverify';

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (details.requiresReason && !reason.trim()) {
      setError('يرجى كتابة سبب الإجراء قبل التأكيد.');
      return;
    }
    onConfirm(reason.trim());
  };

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
        initial={{ opacity: 0, y: reduceMotion ? 0 : 16, scale: reduceMotion ? 1 : 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: reduceMotion ? 0 : 12, scale: reduceMotion ? 1 : 0.98 }}
        transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeOut' }}
        className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-confirmation-title"
      >
        <div className={`px-6 py-5 text-white sm:px-7 ${isRejecting ? 'bg-gradient-to-l from-rose-700 to-rose-500' : 'bg-gradient-to-l from-[#5C4033] to-[#3E2A20]'}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="mb-1 text-xs font-bold text-white/70">تأكيد إجراء المراجعة · #{report.id}</p>
              <h2 id="review-confirmation-title" className="text-xl font-black">{details.title}</h2>
              <p className="mt-1 text-sm text-white/80">{reportTitle}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق نافذة التأكيد" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-7">
          <p className="text-sm leading-6 text-slate-600">{details.description}</p>
          <label className="block">
            <span className="mb-2 flex items-center justify-between gap-2 text-sm font-bold text-slate-700">
              <span>سبب الإجراء{details.requiresReason && <span className="mr-1 text-rose-600">*</span>}</span>
              {!details.requiresReason && <span className="text-[11px] font-medium text-slate-400">اختياري</span>}
            </span>
            <textarea
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (error) setError('');
              }}
              rows={4}
              aria-required={details.requiresReason}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'review-reason-error' : undefined}
              placeholder={details.requiresReason ? 'اكتب سبب هذا الإجراء...' : 'أضف ملاحظة اختيارية...'}
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-100"
            />
            {error && <span id="review-reason-error" role="alert" className="mt-2 block text-xs font-semibold text-rose-600">{error}</span>}
          </label>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50">
              إلغاء
            </button>
            <button type="submit" className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition hover:-translate-y-0.5 ${
              isRejecting ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#5C4033] hover:bg-[#3E2A20]'
            }`}>
              <Send className="h-4 w-4" />
              تأكيد {details.label}
            </button>
          </div>
        </form>
      </motion.section>
    </motion.div>
  );
}

// Modal جديد: تفاصيل تقرير الفريق الميداني عند إعادة الفتح
function FieldReportReopenModal({ report, onClose, onConfirm }: {
  report: FieldReport;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reason.trim()) {
      setError('يرجى كتابة سبب إعادة الفتح.');
      return;
    }
    onConfirm(reason.trim());
  };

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
        initial={{ opacity: 0, y: reduceMotion ? 0 : 16, scale: reduceMotion ? 1 : 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: reduceMotion ? 0 : 12, scale: reduceMotion ? 1 : 0.98 }}
        transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeOut' }}
        className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-gradient-to-l from-[#5C4033] to-[#3E2A20] px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="mb-1 text-xs font-bold text-white/70">تقرير الفريق الميداني · #{report.id}</p>
              <h2 className="text-xl font-black">{report.location}</h2>
              <p className="mt-1 text-sm text-white/80">{report.fieldTeam} · {report.fieldDate}</p>
            </div>
            <button onClick={onClose} aria-label="إغلاق" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 p-6">
            {/* تفاصيل التقييم */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-500 mb-1">تصنيف AI</p>
                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${damageStyles[report.aiClass]}`}>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {damageLabels[report.aiClass]}
                </span>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-500 mb-1">درجة الثقة</p>
                <p className="text-sm font-bold text-slate-800">{Math.round(report.confidence * 100)}%</p>
              </div>
            </div>

            {/* الملاحظات الميدانية */}
            <div>
              <p className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-500" />
                ملاحظات الفريق الميداني
              </p>
              <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-700 leading-6">
                {report.fieldNotes}
              </div>
            </div>

            {/* الصور المرفقة */}
            <div>
              <p className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-slate-500" />
                الصور المرفقة ({report.droneImages})
              </p>
              {report.droneImages > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: report.droneImages }).map((_, idx) => (
                    <div key={idx} className="aspect-square bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                      <span className="text-xs">صورة {idx + 1}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-500 text-center">
                  لا توجد صور مرفقة
                </div>
              )}
            </div>

            {/* سبب إعادة الفتح */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                سبب إعادة الفتح <span className="text-rose-600">*</span>
              </label>
              <textarea
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
                rows={3}
                placeholder="اكتب سبب إعادة الفتح..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-100"
              />
              {error && <span role="alert" className="mt-2 block text-xs font-semibold text-rose-600">{error}</span>}
            </div>
          </div>

          {/* Footer */}
          <div className="flex gap-2 p-6 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-lg font-bold hover:bg-slate-50 transition"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 bg-amber-500 text-white rounded-lg font-bold hover:bg-amber-600 transition inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              تأكيد إعادة الفتح
            </button>
          </div>
        </form>
      </motion.section>
    </motion.div>
  );
}

export default function PendingReviewsPage({ userRole }: PendingReviewsPageProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ReviewTab>('gov');
  const [govReports, setGovReports] = useState(initialGovReports);
  const [fieldReports, setFieldReports] = useState(initialFieldReports);
  const [selectedReport, setSelectedReport] = useState<ReviewReport | null>(null);
  const [modalAction, setModalAction] = useState<ModalAction | null>(null);
  const [notice, setNotice] = useState('');
  const [reopenFieldReport, setReopenFieldReport] = useState<FieldReport | null>(null);

  const closeModal = () => {
    setSelectedReport(null);
    setModalAction(null);
  };

  const openAction = (report: ReviewReport, action: ModalAction) => {
    // إذا كان تقريراً ميدانياً وإجراء "إعادة فتح"، افتح Modal التفاصيل
    if (report.source === 'field' && action === 'reopen') {
      setReopenFieldReport(report);
      return;
    }
    setSelectedReport(report);
    setModalAction(action);
  };

  const handleVerify = (report: ReviewReport) => {
    if (report.source === 'gov') {
      navigate(`/damage-analysis?assessment=${report.id}`);
    }
  };

  const handleConfirm = (reason: string) => {
    if (!selectedReport || !modalAction) return;

    if (selectedReport.source === 'gov') {
      setGovReports((current) => current.filter((report) => report.id !== selectedReport.id));
    } else {
      setFieldReports((current) => current.filter((report) => report.id !== selectedReport.id));
    }

    const reasonMessage = reason ? ' وتم حفظ السبب' : '';
    setNotice(`تم تنفيذ «${actionDetails[modalAction].label}» على التقرير #${selectedReport.id}${reasonMessage}.`);
    closeModal();
  };

  const handleReopenField = (reason: string) => {
    if (!reopenFieldReport) return;
    setFieldReports((current) => current.filter((report) => report.id !== reopenFieldReport.id));
    setNotice(`تم إعادة فتح التقييم الميداني #${reopenFieldReport.id}. السبب: ${reason}`);
    setReopenFieldReport(null);
  };

  const reports = activeTab === 'gov' ? govReports : fieldReports;
  const totalPending = govReports.length + fieldReports.length;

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
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold text-amber-300"><ShieldCheck className="h-4 w-4" /> مركز التحقق والاعتماد</p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">مراجعة التقييمات</h1>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">راجع تقارير الموظفين والفرق الميدانية، وقارن تصنيف الذكاء الاصطناعي بدرجة الثقة والملاحظات.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.08] px-4 py-3 backdrop-blur-sm">
              <p className="text-xs text-slate-300">إجمالي المراجعات المعلقة</p>
              <p className="mt-1 text-3xl font-black tabular-nums">{totalPending}</p>
            </div>
          </div>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.08 }}
          className="inline-flex w-full flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm sm:w-auto"
          role="tablist"
          aria-label="نوع التقارير المعلقة"
        >
          {([
            { id: 'gov', label: 'تقارير الموظفين', icon: Building2, count: govReports.length },
            { id: 'field', label: 'تقارير الفريق الميداني', icon: Users, count: fieldReports.length },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`pending-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`relative z-0 inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition sm:flex-none sm:px-5 ${
                  selected ? 'text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="pending-review-tab-indicator"
                    className="absolute inset-0 -z-10 rounded-xl bg-[#5C4033]"
                    transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon className="h-4 w-4" />
                {tab.label}
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${selected ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </motion.section>

        <section
          id={`pending-panel-${activeTab}`}
          role="tabpanel"
          aria-label={activeTab === 'gov' ? 'تقارير الموظفين المعلقة' : 'تقارير الفريق الميداني المعلقة'}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: reduceMotion ? 0 : 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: reduceMotion ? 0 : -10 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              className="space-y-4"
            >
              {reports.length ? (
                reports.map((report, index) => (
                  <ReviewCard
                    key={report.id}
                    report={report}
                    index={index}
                    reduceMotion={reduceMotion}
                    onAction={(action) => openAction(report, action)}
                    onVerify={() => handleVerify(report)}
                  />
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                  <CircleCheck className="mx-auto mb-3 h-11 w-11 text-emerald-500" />
                  <p className="font-bold text-slate-700">لا توجد تقارير معلقة</p>
                  <p className="mt-1 text-sm text-slate-400">تمت مراجعة جميع التقارير في هذه الفئة.</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
              role="status"
              className="fixed bottom-5 left-5 z-40 flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-sm font-semibold text-emerald-800 shadow-xl"
            >
              <CircleCheck className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice('')} aria-label="إغلاق الإشعار" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {selectedReport && modalAction && (
          <ReviewConfirmationModal
            report={selectedReport}
            action={modalAction}
            onClose={closeModal}
            onConfirm={handleConfirm}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {reopenFieldReport && (
          <FieldReportReopenModal
            report={reopenFieldReport}
            onClose={() => setReopenFieldReport(null)}
            onConfirm={handleReopenField}
          />
        )}
      </AnimatePresence>
    </MainLayout>
  );
}