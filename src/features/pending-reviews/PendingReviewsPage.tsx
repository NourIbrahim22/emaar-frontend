import { useEffect, useState, useMemo, useRef, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { getEmployeeReports, getFieldTeamReports, getPendingAssessments,
  type EmployeeReport, type FieldTeamReport, type PendingAssessment } from '../../lib/api';
import { levelLabels, reviewLabels } from '../damage-analysis/useAnalysis';
import {
  Building2,
  CalendarDays,
  CheckCircle,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
  X,
  Eye,
  Search,
  Filter,
  Command,
  AlertTriangle,
  TrendingUp,
  CheckSquare,
  Square,
  Check,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface PendingReviewsPageProps {
  userRole: UserRole;
}

/* ============================================================
   Types
   ============================================================ */
interface GovReport {
  status: EmployeeReport['status'];
  source: 'gov';
  id: string;
  projectName: string;
  location: string;
  budget: number;
  sector: string;
  aiClass: DamageClass;
  confidence: number | null;
  projectDetails: string;
  govDate: string;
  modelVersion: string;
}

interface FieldReport {
  source: 'field';
  id: string;
  assetId: string;
  location: string;
  aiClass: DamageClass;
  confidence: number | null;
  fieldNotes: string;
  status: FieldTeamReport['status'];
  imageUrl: string | null;
  area: number | null;
  completedAt: string | null;
  region: string;
  assignee: string;
  fieldDate: string;
  fieldTeam: string;
}

type DamageClass = 'unknown' | 'no_damage' | 'minor' | 'major' | 'destroyed';
type ReviewReport = GovReport | FieldReport;
type ReviewTab = 'gov' | 'field' | 'pending';
type ModalAction =
  | 'approve'
  | 'request_modification'
  | 'reject'
  | 'reopen'
  | 'approve_send_gov'
  | 'reject_reverify';
type SortKey = 'recent' | 'oldest' | 'confidence-asc' | 'confidence-desc' | 'budget';
type ConfidenceFilter = 'all' | 'high' | 'medium' | 'low';

/* ============================================================
   Constants
   ============================================================ */
function damageClass(level: string | null): DamageClass {
  if (level === 'intact' || level === 'no_damage') return 'no_damage';
  if (level === 'minor' || level === 'major' || level === 'destroyed') return level;
  return 'unknown';
}

function employeeCard(row: EmployeeReport): GovReport {
  return {
    source: 'gov', id: row.id, projectName: row.project_name, location: row.p_code_name || 'غير محدد',
    budget: Number(row.allocated_budget), sector: row.sector || 'غير محدد',
    aiClass: damageClass(row.damage_level), confidence: confidenceOf(row),
    status: row.status, projectDetails: row.project_details || '—',
    govDate: row.created_at || row.last_report_at || '', modelVersion: row.model_version || '',
  };
}

function fieldCard(row: FieldTeamReport): FieldReport {
  return {
    source: 'field', id: row.id, assetId: row.asset_id, location: row.p_code_name,
    aiClass: damageClass(row.observed_damage || row.damage_level), confidence: confidenceOf(row),
    fieldNotes: [row.field_notes, row.security_warning].filter(Boolean).join(' · ') || '—',
    status: row.status, imageUrl: row.drone_image_url,
    area: row.area_sqm, completedAt: row.completed_at, region: row.p_code || 'unknown',
    assignee: row.assigned_user || 'unassigned', fieldDate: row.created_at || '',
    fieldTeam: row.assigned_user_name || 'غير محدد',
  };
}

const DAMAGE_LABELS: Record<DamageClass, string> = {
  unknown: 'غير محدد',
  no_damage: 'سليم',
  minor: 'متضرر طفيف',
  major: 'متضرر كبير',
  destroyed: 'مدمر كلياً',
};

const DAMAGE_STYLES: Record<DamageClass, { bg: string; text: string; dot: string }> = {
  unknown: { bg: 'bg-[#FAF3E8]', text: 'text-[#96754F]', dot: 'bg-[#E5D5BF]' },
  no_damage: { bg: 'bg-[#6B7A4A]/15', text: 'text-[#6B7A4A]', dot: 'bg-[#6B7A4A]' },
  minor: { bg: 'bg-[#E8B67A]/30', text: 'text-[#8B6F47]', dot: 'bg-[#E8B67A]' },
  major: { bg: 'bg-[#B87333]/15', text: 'text-[#8B4513]', dot: 'bg-[#B87333]' },
  destroyed: { bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500' },
};

const projectLabels = {
  pending_analysis: 'إنشاء مشروع بانتظار تحليل الأضرار',
  final_approved: 'موافقة نهائية',
  revision_approved: 'موافقة على التعديل',
  revision_rejected: 'رفض التعديل',
} satisfies Record<EmployeeReport['status'], string>;

const fieldLabels = {
  pending: 'بانتظار التنفيذ',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
} satisfies Record<FieldTeamReport['status'], string>;

const reportLabels = { ...projectLabels, ...fieldLabels };
const reportStyles = {
  pending_analysis: DAMAGE_STYLES.minor,
  final_approved: DAMAGE_STYLES.no_damage,
  revision_approved: DAMAGE_STYLES.no_damage,
  revision_rejected: DAMAGE_STYLES.destroyed,
  pending: DAMAGE_STYLES.minor,
  in_progress: DAMAGE_STYLES.major,
  completed: DAMAGE_STYLES.no_damage,
};

const ACTION_DETAILS: Record<
  ModalAction,
  { title: string; label: string; description: string; requiresReason: boolean; tone: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  approve: {
    title: 'الموافقة على التقرير',
    label: 'موافقة',
    description: 'سيتم اعتماد تقرير الموظف وإزالته من قائمة المراجعة.',
    requiresReason: false,
    tone: 'success',
  },
  request_modification: {
    title: 'طلب تعديل التقرير',
    label: 'طلب تعديل',
    description: 'سيتم إعادة التقرير إلى الجهة المرسلة مع ملاحظاتك.',
    requiresReason: true,
    tone: 'warning',
  },
  reject: {
    title: 'رفض التقرير',
    label: 'رفض',
    description: 'سيتم رفض التقرير وإزالته من قائمة المراجعة.',
    requiresReason: true,
    tone: 'danger',
  },
  reopen: {
    title: 'إعادة فتح التقييم',
    label: 'إعادة فتح',
    description: 'سيعود التقييم إلى الفريق الميداني للتحقق من جديد.',
    requiresReason: true,
    tone: 'warning',
  },
  approve_send_gov: {
    title: 'اعتماد وإرسال للموظف',
    label: 'اعتماد وإرسال',
    description: 'سيتم اعتماد التقييم وإرساله إلى موظف الإدارة للمتابعة.',
    requiresReason: false,
    tone: 'success',
  },
  reject_reverify: {
    title: 'رفض وإعادة التحقق',
    label: 'رفض وإعادة تحقق',
    description: 'سيعاد التقييم إلى الفريق الميداني للتحقق من البيانات.',
    requiresReason: true,
    tone: 'danger',
  },
};

/* ============================================================
   Helpers
   ============================================================ */
const formatBudget = (v: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(v);

const formatDateTime = (s: string) => {
  try {
    return new Intl.DateTimeFormat('ar-SY', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(s));
  } catch {
    return s;
  }
};

const confidenceTone = (c: number) => {
  if (c >= 0.85) return { fill: '#6B7A4A', text: 'text-[#6B7A4A]', label: 'مرتفعة' };
  if (c >= 0.7) return { fill: '#B87333', text: 'text-[#B87333]', label: 'متوسطة' };
  return { fill: '#B91C1C', text: 'text-red-700', label: 'منخفضة' };
};

const matchConfidence = (c: number, filter: ConfidenceFilter) => {
  if (filter === 'all') return true;
  if (filter === 'high') return c >= 0.85;
  if (filter === 'medium') return c >= 0.7 && c < 0.85;
  return c < 0.7;
};

/* ============================================================
   ConfidenceBar
   ============================================================ */
function ConfidenceBar({ confidence, reduceMotion }: { confidence: number; reduceMotion: boolean }) {
  const tone = confidenceTone(confidence);
  const percent = Math.round(confidence * 100);
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#96754F]">ثقة النموذج</span>
        <span className={`text-[11px] font-extrabold tabular-nums ${tone.text}`}>
          {percent}% · {tone.label}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-[#E5D5BF]"
        role="progressbar"
        aria-label="درجة ثقة النموذج"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: reduceMotion ? 0 : 0.8, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ backgroundColor: tone.fill }}
        />
      </div>
    </div>
  );
}

/* ============================================================
   ReviewCard
   ============================================================ */
function ReviewCard({
  report,
  index,
  onAction,
  onVerify,
  selected,
  onToggleSelect,
  reduceMotion,
}: {
  report: ReviewReport;
  index: number;
  onAction: (action: ModalAction) => void;
  onVerify: () => void;
  selected: boolean;
  onToggleSelect: () => void;
  reduceMotion: boolean;
}) {
  const isGov = report.source === 'gov';
  const subject = isGov ? report.projectName : 'تقرير التحقق الميداني';
  const date = isGov ? report.govDate : report.fieldDate;
  const damage = DAMAGE_STYLES[report.aiClass];
  const badge = reportStyles[report.status];
  const lowConfidence = report.confidence != null && report.confidence < 0.7;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.98 }}
      transition={{
        duration: reduceMotion ? 0 : 0.32,
        delay: reduceMotion ? 0 : Math.min(index * 0.05, 0.25),
      }}
      className={`group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition-all sm:p-5 ${
        selected
          ? 'border-[#B87333] ring-2 ring-[#B87333]/20'
          : 'border-[#E5D5BF] hover:border-[#B87333] hover:shadow-md'
      }`}
    >
      {lowConfidence && (
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-l from-red-500 to-orange-500" />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          {/* Select checkbox */}
          <button
            onClick={onToggleSelect}
            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border-2 transition ${
              selected
                ? 'border-[#B87333] bg-[#B87333] text-white'
                : 'border-[#E5D5BF] bg-white text-transparent hover:border-[#B87333]'
            }`}
            aria-label={selected ? 'إلغاء التحديد' : 'تحديد'}
            aria-pressed={selected}
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </button>

          <div className="min-w-0">
            <p className="mb-1 break-all text-[10px] font-mono text-[#96754F]">
              #{report.id} · {isGov ? 'تقرير حكومي' : report.assetId}
            </p>
            <h2 className="truncate text-sm font-extrabold text-[#2D1B0E]">{subject}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B4A2E]">
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3 text-[#B87333]" />
                {report.location}
              </span>
              <span className="flex items-center gap-1">
                <CalendarDays className="h-3 w-3 text-[#96754F]" />
                {date ? formatDateTime(date) : '—'}
              </span>
              <span className={`rounded-full px-2 py-1 font-bold ${badge.bg} ${badge.text}`}>
                {reportLabels[report.status]}
              </span>
              {isGov ? (
                <span>· {report.sector}</span>
              ) : (
                <>
                  <span>· {report.fieldTeam}</span>
                  {report.area != null && <span>· {report.area} م²</span>}
                  {report.completedAt && <span>اكتمل في {formatDateTime(report.completedAt)}</span>}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full ${damage.bg} ${damage.text} px-2 py-1 text-[10px] font-extrabold`}
          >
            <ShieldCheck className="h-2.5 w-2.5" />
            {DAMAGE_LABELS[report.aiClass]}
          </span>
          {lowConfidence && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-1.5 py-1 text-[9px] font-bold text-red-700">
              <AlertTriangle className="h-2.5 w-2.5" />
              منخفضة
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-[#FAF3E8] p-3">
        {report.confidence == null ? <span className="text-[11px] font-semibold text-[#96754F]">ثقة النموذج · غير محدد</span>
          : <ConfidenceBar confidence={report.confidence} reduceMotion={reduceMotion} />}
        {isGov && (
          <div className="mt-2 flex items-center justify-between border-t border-[#E5D5BF]/60 pt-2">
            <span className="text-[10px] text-[#96754F]">الميزانية المقترحة</span>
            <span className="text-xs font-extrabold text-[#6B3A1F]">
              {formatBudget(report.budget)}
            </span>
          </div>
        )}
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-5 text-[#6B4A2E]">
        {isGov ? report.projectDetails : report.fieldNotes}
      </p>
      {!isGov && report.imageUrl && (
        <a href={report.imageUrl} target="_blank" rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-2 text-xs font-bold text-brand hover:underline">
          <img src={report.imageUrl} loading="lazy" alt="صورة التحقق الميداني"
            className="h-16 w-24 rounded-lg border border-line object-cover" />
          عرض الصورة الميدانية
        </a>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E5D5BF]/60 pt-3">
        {isGov ? (
          <>
            <ActionButton action="approve" onClick={() => onAction('approve')} />
            <ActionButton action="request_modification" onClick={() => onAction('request_modification')} />
            <ActionButton action="reject" onClick={() => onAction('reject')} />
            <button
              onClick={onVerify}
              className="ml-auto flex items-center gap-1 rounded-lg border border-[#4A6372]/30 bg-[#4A6372]/10 px-2.5 py-1.5 text-[10px] font-bold text-[#4A6372] transition hover:bg-[#4A6372]/20"
            >
              <Eye className="h-3 w-3" />
              تحقق
            </button>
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
  const tones = {
    success: 'border-[#6B7A4A]/30 bg-[#6B7A4A] text-white hover:bg-[#4D5938]',
    warning: 'border-[#B87333]/30 bg-[#B87333] text-white hover:bg-[#8B4513]',
    danger: 'border-red-300 bg-red-600 text-white hover:bg-red-700',
    neutral: 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:bg-[#FAF3E8]',
  };
  const icons = {
    approve: CheckCircle,
    request_modification: RefreshCw,
    reject: X,
    reopen: RefreshCw,
    approve_send_gov: CheckCircle,
    reject_reverify: X,
  };
  const details = ACTION_DETAILS[action];
  const Icon = icons[action];

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold shadow-sm transition ${tones[details.tone]}`}
    >
      <Icon className="h-3 w-3" />
      {details.label}
    </motion.button>
  );
}

/* ============================================================
   Confirmation Modal
   ============================================================ */
function ReviewConfirmationModal({
  report,
  action,
  onClose,
  onConfirm,
}: {
  report: ReviewReport;
  action: ModalAction;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const details = ACTION_DETAILS[action];
  const reportTitle = report.source === 'gov' ? report.projectName : 'تقرير التحقق الميداني';
  const isDanger = details.tone === 'danger';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (details.requiresReason && !reason.trim()) {
      setError('يرجى كتابة سبب الإجراء قبل التأكيد.');
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.section
        initial={{ opacity: 0, y: reduceMotion ? 0 : 16, scale: reduceMotion ? 1 : 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: reduceMotion ? 0 : 12, scale: reduceMotion ? 1 : 0.98 }}
        transition={{ duration: reduceMotion ? 0 : 0.24 }}
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-modal-title"
      >
        <div
          className={`px-5 py-4 text-white ${
            isDanger
              ? 'bg-gradient-to-l from-red-700 to-red-600'
              : 'bg-gradient-to-l from-[#6B3A1F] to-[#B87333]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold text-white/70">
                تأكيد إجراء · #{report.id}
              </p>
              <h2 id="review-modal-title" className="mt-0.5 text-lg font-extrabold">
                {details.title}
              </h2>
              <p className="mt-0.5 truncate text-xs text-white/75">{reportTitle}</p>
            </div>
            <button
              onClick={onClose}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <p className="text-xs leading-5 text-[#6B4A2E]">{details.description}</p>

          <div>
            <label className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#2D1B0E]">
              <span>
                سبب الإجراء
                {details.requiresReason && <span className="mr-1 text-red-500">*</span>}
              </span>
              {!details.requiresReason && (
                <span className="text-[10px] font-medium text-[#96754F]">اختياري</span>
              )}
            </label>
            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError('');
              }}
              rows={4}
              aria-required={details.requiresReason}
              aria-invalid={Boolean(error)}
              placeholder={details.requiresReason ? 'اكتب سبب هذا الإجراء...' : 'أضف ملاحظة اختيارية...'}
              className={`w-full resize-none rounded-lg border bg-[#FAF3E8] px-3 py-2.5 text-xs leading-5 text-[#2D1B0E] outline-none transition placeholder:text-[#96754F] focus:bg-white focus:ring-2 ${
                error
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/20'
              }`}
            />
            {error && (
              <p role="alert" className="mt-1 flex items-center gap-1 text-[10px] font-bold text-red-600">
                <AlertTriangle className="h-3 w-3" />
                {error}
              </p>
            )}
          </div>

          <div className="flex gap-2 border-t border-[#E5D5BF]/60 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled title="التقارير للقراءة فقط"
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-60 ${
                isDanger
                  ? 'bg-gradient-to-l from-red-700 to-red-600'
                  : 'bg-gradient-to-l from-[#B87333] to-[#6B3A1F]'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              تأكيد {details.label}
            </button>
          </div>
        </form>
      </motion.section>
    </motion.div>
  );
}

/* ============================================================
   Main
   ============================================================ */
const statusStyles = {
  pending: DAMAGE_STYLES.minor,
  revision_requested: DAMAGE_STYLES.destroyed,
  field_verification: DAMAGE_STYLES.major,
  approved: DAMAGE_STYLES.no_damage,
};
const pageSize = 30;
const filterStyle = 'h-9 rounded-lg border border-[#E5D5BF] bg-white px-2 text-[11px] font-medium text-[#6B4A2E] outline-none transition hover:bg-[#FAF3E8] focus:border-[#B87333]';
const emptyAssessments: PendingAssessment[] = [];

function confidenceOf(row: { confidence: number | string | null }) {
  if (row.confidence == null) return null;
  const n = Number(row.confidence);
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return n > 1 ? n / 100 : n;
}

function AssessmentCard({ row, reduceMotion }: { row: PendingAssessment; reduceMotion: boolean }) {
  const status = row.status || 'pending';
  const badge = statusStyles[status];
  const confidence = confidenceOf(row);
  return (
    <article className="group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition-all sm:p-5 border-[#E5D5BF] hover:border-[#B87333] hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="mb-1 break-all text-[10px] font-mono text-[#96754F]">#{row.id}</p>
          <h2 className="truncate text-sm font-extrabold text-[#2D1B0E]">{row.p_code_name} · {row.area_sqm} م²</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B4A2E]">
            {row.damage_level ? levelLabels[row.damage_level] : 'غير محدد'}
            {row.last_activity && <span>{formatDateTime(row.last_activity)}</span>}
          </div>
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full ${badge.bg} ${badge.text} px-2 py-1 text-[10px] font-extrabold`}>
          <ShieldCheck className="h-2.5 w-2.5" />
          {reviewLabels[status]}
        </span>
      </div>
      <div className="mt-3 rounded-xl bg-[#FAF3E8] p-3">
        {confidence == null ? <span className="text-[11px] font-semibold text-[#96754F]">ثقة النموذج · غير محدد</span>
          : <ConfidenceBar confidence={confidence} reduceMotion={reduceMotion} />}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E5D5BF]/60 pt-3">
        <Link to={'/damage-analysis?asset_id=' + row.id}
          className="ml-auto flex items-center gap-1 rounded-lg border border-[#4A6372]/30 bg-[#4A6372]/10 px-2.5 py-1.5 text-[10px] font-bold text-[#4A6372] transition hover:bg-[#4A6372]/20">
          <Eye className="h-3 w-3" />
          مراجعة
        </Link>
      </div>
    </article>
  );
}

export default function PendingReviewsPage({ userRole }: PendingReviewsPageProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const { user } = useAuth();
  const canSeeProjects = userRole === 'gov_employee' || userRole === 'admin';
  const canSeeTasks = canSeeProjects || userRole === 'field_team';
  const canReview = userRole === 'engineer';
  const [activeTab, setActiveTab] = useState<ReviewTab>(canReview ? 'pending' : canSeeProjects ? 'gov' : 'field');
  const live = activeTab === 'pending';
  const employees = useQuery({
    queryKey: ['employee-reports', user?.id], queryFn: () => getEmployeeReports(),
    enabled: canSeeProjects, gcTime: 0, retry: 1,
  });
  const team = useQuery({
    queryKey: ['field-team-reports', user?.id], queryFn: () => getFieldTeamReports(),
    enabled: canSeeTasks, gcTime: 0, retry: 1,
  });
  const pending = useQuery({
    queryKey: ['pending-assessments', user?.id], enabled: canReview,
    queryFn: () => getPendingAssessments(),
    gcTime: 0,
    retry: 1,
  });
  const assessments = pending.data ?? emptyAssessments;
  const [status, setStatus] = useState('');
  const [level, setLevel] = useState('');
  const [assignee, setAssignee] = useState('');
  const [region, setRegion] = useState('');
  const current = live ? pending : activeTab === 'gov' ? employees : team;
  const govReports = useMemo(() => (employees.data ?? []).map(employeeCard), [employees.data]);
  const fieldReports = useMemo(() => (team.data ?? []).map(fieldCard), [team.data]);
  const [selectedReport, setSelectedReport] = useState<ReviewReport | null>(null);
  const [modalAction, setModalAction] = useState<ModalAction | null>(null);
  const [notice, setNotice] = useState<string>('');

  /* ---------- Filters ---------- */
  const [query, setQuery] = useState('');
  const [confidenceFilter, setConfidenceFilter] = useState<ConfidenceFilter>('all');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('recent');
  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  /* ---------- Bulk ---------- */
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const searchRef = useRef<HTMLInputElement>(null);

  /* ---------- Ctrl+K ---------- */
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

  /* ---------- Auto-dismiss notice ---------- */
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  /* ---------- Filter + sort ---------- */
  const filtered = useMemo(() => {
    let list: ReviewReport[] = activeTab === 'gov' ? govReports : fieldReports;

    if (status) list = list.filter(r => r.status === status);
    if (activeTab === 'field') {
      if (assignee) list = list.filter(r => r.source === 'field' && r.assignee === assignee);
      if (region) list = list.filter(r => r.source === 'field' && r.region === region);
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((r) => {
        const text =
          r.source === 'gov'
            ? `${r.id} ${r.projectName} ${r.location} ${r.sector} ${r.projectDetails}`
            : `${r.id} ${r.location} ${r.fieldTeam} ${r.assetId} ${r.fieldNotes}`;
        return text.toLowerCase().includes(q);
      });
    }

    if (confidenceFilter !== 'all') {
      list = list.filter((r) => r.confidence != null && matchConfidence(r.confidence, confidenceFilter));
    }

    if (activeTab === 'gov' && sectorFilter !== 'all') {
      list = list.filter((r) => r.source === 'gov' && r.sector === sectorFilter);
    }

    const sorted = [...list];
    switch (sortKey) {
      case 'recent': {
        sorted.sort((a, b) => {
          const aDate = a.source === 'gov' ? a.govDate : a.fieldDate;
          const bDate = b.source === 'gov' ? b.govDate : b.fieldDate;
          return (Date.parse(bDate) || 0) - (Date.parse(aDate) || 0);
        });
        break;
      }
      case 'oldest': {
        sorted.sort((a, b) => {
          const aDate = a.source === 'gov' ? a.govDate : a.fieldDate;
          const bDate = b.source === 'gov' ? b.govDate : b.fieldDate;
          return (Date.parse(aDate) || Infinity) - (Date.parse(bDate) || Infinity);
        });
        break;
      }
      case 'confidence-asc':
        sorted.sort((a, b) => (a.confidence ?? 2) - (b.confidence ?? 2));
        break;
      case 'confidence-desc':
        sorted.sort((a, b) => (b.confidence ?? -1) - (a.confidence ?? -1));
        break;
      case 'budget':
        sorted.sort((a, b) => {
          const aB = a.source === 'gov' ? a.budget : 0;
          const bB = b.source === 'gov' ? b.budget : 0;
          return bB - aB;
        });
        break;
    }
    return sorted;
  }, [activeTab, govReports, fieldReports, query, confidenceFilter, sectorFilter, sortKey, status, region, assignee]);

  const regions = useMemo(() => Array.from(new Map(
    assessments.map(row => [row.p_code, row.p_code_name])
  )), [assessments]);

  const visibleAssessments = useMemo(() => {
    const term = query.trim().toLowerCase();
    const rows = assessments.filter(row => {
      if (status && (row.status || 'pending') !== status) return false;
      if (level && (row.damage_level || 'null') !== level) return false;
      if (region && row.p_code !== region) return false;
      const confidence = confidenceOf(row);
      if (confidenceFilter !== 'all' && (confidence == null || !matchConfidence(confidence, confidenceFilter))) return false;
      return !term || [row.id, row.p_code_name, row.engineer_notes].join(' ').toLowerCase().includes(term);
    });
    if (sortKey === 'oldest') rows.reverse();
    if (sortKey === 'confidence-asc' || sortKey === 'confidence-desc') {
      rows.sort((a, b) => {
        const x = confidenceOf(a);
        const y = confidenceOf(b);
        if (x == null || y == null) return Number(x == null) - Number(y == null);
        return sortKey === 'confidence-asc' ? x - y : y - x;
      });
    }
    return rows;
  }, [assessments, query, confidenceFilter, status, level, region, sortKey]);

  const pageCount = Math.ceil(visibleAssessments.length / pageSize);
  const currentPage = Math.max(0, Math.min(page, pageCount - 1));
  useEffect(() => {
    setPage(0);
  }, [query, confidenceFilter, status, level, region, sortKey]);

  /* ---------- Actions ---------- */
  const openAction = (report: ReviewReport, action: ModalAction) => {
    setSelectedReport(report);
    setModalAction(action);
  };

  const closeModal = () => {
    setSelectedReport(null);
    setModalAction(null);
  };

  const readOnlyNotice = () => setNotice('التقارير للقراءة فقط');
  const handleConfirm = () => {
    closeModal();
    readOnlyNotice();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((r) => r.id)));
    }
  };

  const resetFilters = () => {
    setQuery('');
    setConfidenceFilter('all');
    setSectorFilter('all');
    setStatus('');
    setLevel('');
    setRegion('');
    setAssignee('');
  };

  const hasActiveFilters =
    query.trim() !== '' || confidenceFilter !== 'all' || Boolean(status || level || region || assignee) || sectorFilter !== 'all';

  const reports = filtered;
  const totalPending = pending.data?.length ?? '—';
  const govCount = employees.data?.length ?? '—';
  const fieldCount = team.data?.length ?? '—';
  const scores = (live ? assessments.map(confidenceOf) : [...govReports, ...fieldReports].map(r => r.confidence))
    .filter(n => n !== null);
  const lowCount = scores.filter(n => n < 0.7).length;
  const average = scores.length ? Math.round(scores.reduce((sum, n) => sum + n, 0) * 100 / scores.length) + '%' : '—';

  /* ============================================================
     Render
     ============================================================ */
  return (
    <MainLayout userRole={userRole}>
      <motion.div
        className="space-y-5 pb-8"
        variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06 } } }}
        initial="hidden"
        animate="visible"
      >
        {/* ============ HERO ============ */}
        <motion.header
          variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
          className="page-banner"
        >
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-10 h-56 w-56 rounded-full bg-[#E8B67A]/15 blur-3xl" />

          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-[#E8B67A]">
                <ShieldCheck className="h-3.5 w-3.5" />
                مركز التحقق والاعتماد
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">التقارير</h1>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                راجع تقارير الموظفين والفرق الميدانية، وقارن تصنيف الذكاء الاصطناعي بدرجة الثقة.
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-center backdrop-blur">
              <p className="text-[10px] font-bold text-white/60">إجمالي المراجعات المعلقة</p>
              <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{totalPending}</p>
            </div>
          </div>
        </motion.header>

        {/* ============ KPI CHIPS ============ */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KpiChip icon={Building2} label="تقارير الموظفين" value={String(govCount)} accent="#4A6372" />
          <KpiChip icon={Users} label="تقارير ميدانية" value={String(fieldCount)} accent="#6B7A4A" />
          <KpiChip
            icon={AlertTriangle}
            label="ثقة منخفضة"
            value={String(lowCount)}
            accent="#B91C1C"
            trend={lowCount > 0}
          />
          <KpiChip
            icon={TrendingUp}
            label="متوسط الثقة"
            value={average}
            accent="#B87333"
          />
        </motion.section>

        {/* ============ TABS + TOOLBAR ============ */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="space-y-3"
        >
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="نوع المراجعة"
            className="inline-flex w-full flex-wrap gap-1 rounded-xl border border-[#E5D5BF] bg-white p-1.5 shadow-sm"
          >
            {([
              { id: 'gov', label: 'تقارير الموظفين', icon: Building2, count: govCount },
              { id: 'field', label: 'تقارير الفريق الميداني', icon: Users, count: fieldCount },
              { id: 'pending', label: 'التقييمات المعلقة', icon: ShieldCheck, count: totalPending },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={selected}
                  disabled={tab.id === 'gov' ? !canSeeProjects : tab.id === 'field' ? !canSeeTasks : !canReview}
                  onClick={() => {
                    if (tab.id !== activeTab) {
                      setSelectedIds(new Set());
                      resetFilters();
                    }
                    setActiveTab(tab.id);
                    if (tab.id !== 'gov' && sortKey === 'budget') setSortKey('recent');
                  }}
                  className={`relative inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                    selected ? 'text-white' : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="pending-tabs"
                      className="absolute inset-0 -z-0 rounded-lg bg-gradient-to-l from-[#6B3A1F] to-[#B87333]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <Icon className={`relative z-10 h-3.5 w-3.5 ${selected ? 'text-[#E8B67A]' : ''}`} />
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                      selected ? 'bg-white/20 text-white' : 'bg-[#FAF3E8] text-[#96754F]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {!live && <p role="status" className="text-[10px] text-[#96754F]">التقارير للقراءة فقط</p>}

          {/* Toolbar */}
          <div className="rounded-xl border border-[#E5D5BF] bg-white p-2.5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#96754F]" />
                <input
                  ref={searchRef}
                  aria-label="بحث في المراجعات"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث..."
                  className="h-9 w-full rounded-lg border border-[#E5D5BF] bg-[#FAF3E8] pr-9 pl-14 text-xs text-[#2D1B0E] placeholder-[#96754F] transition focus:border-[#B87333] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
                />
                {query ? (
                  <button
                    onClick={() => setQuery('')}
                    className="absolute left-2 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded text-[#96754F] hover:bg-[#E5D5BF]/50"
                    aria-label="مسح"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : (
                  <kbd className="absolute left-2 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 rounded border border-[#E5D5BF] bg-white px-1 py-0.5 text-[9px] font-mono text-[#96754F] sm:flex">
                    <Command className="h-2 w-2" />K
                  </kbd>
                )}
              </div>

              <button
                onClick={() => setShowFilters((v) => !v)}
                className={`flex h-9 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold transition ${
                  hasActiveFilters
                    ? 'border-[#B87333] bg-[#B87333]/10 text-[#6B3A1F]'
                    : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:bg-[#FAF3E8]'
                }`}
              >
                <Filter className="h-3 w-3" />
                فلاتر
              </button>

              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="h-9 rounded-lg border border-[#E5D5BF] bg-white px-2 text-[11px] font-medium text-[#6B4A2E] outline-none transition hover:bg-[#FAF3E8] focus:border-[#B87333]"
                aria-label="ترتيب"
              >
                <option value="recent">الأحدث</option>
                <option value="oldest">الأقدم</option>
                <option value="confidence-asc">الثقة ↑</option>
                <option value="confidence-desc">الثقة ↓</option>
                {activeTab === 'gov' && <option value="budget">الميزانية</option>}
              </select>

              {!live && selectedIds.size > 0 && (
                <button
                  onClick={readOnlyNotice}
                  className="flex h-9 items-center gap-1 rounded-lg bg-gradient-to-l from-[#6B7A4A] to-[#4D5938] px-3 text-[11px] font-bold text-white shadow-sm transition hover:shadow-md"
                >
                  <CheckCircle className="h-3 w-3" />
                  اعتماد {selectedIds.size}
                </button>
              )}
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
                  <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#E5D5BF] pt-2">
                    <span className="text-[10px] font-bold text-[#96754F]">الثقة:</span>
                    {(['all', 'high', 'medium', 'low'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setConfidenceFilter(f)}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                          confidenceFilter === f
                            ? 'border-[#B87333] bg-[#B87333] text-white'
                            : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40'
                        }`}
                      >
                        {f === 'all' ? 'الكل' : f === 'high' ? 'مرتفعة' : f === 'medium' ? 'متوسطة' : 'منخفضة'}
                      </button>
                    ))}
                    {!live && (
                      <select aria-label="حالة التقرير" className={filterStyle} value={status} onChange={e => setStatus(e.target.value)}>
                        <option value="">كل الحالات</option>
                        {Object.entries(activeTab === 'gov' ? projectLabels : fieldLabels).map(([id, label]) =>
                          <option key={id} value={id}>{label}</option>)}
                      </select>
                    )}
                    {activeTab === 'field' && (
                      <>
                        <select aria-label="الفريق الميداني" className={filterStyle} value={assignee} onChange={e => setAssignee(e.target.value)}>
                          <option value="">كل الفرق</option>
                          {Array.from(new Map(fieldReports.map(r => [r.assignee, r.fieldTeam]))).map(([id, name]) =>
                            <option key={id} value={id}>{name}</option>)}
                        </select>
                        <select aria-label="المنطقة" className={filterStyle} value={region} onChange={e => setRegion(e.target.value)}>
                          <option value="">كل المناطق</option>
                          {Array.from(new Map(fieldReports.map(r => [r.region, r.location]))).map(([id, name]) =>
                            <option key={id} value={id}>{name}</option>)}
                        </select>
                      </>
                    )}
                    {activeTab === 'gov' && (
                      <>
                        <span className="mx-1 h-3 w-px bg-[#E5D5BF]" />
                        <span className="text-[10px] font-bold text-[#96754F]">القطاع:</span>
                        {Array.from(new Set(['all', ...govReports.map(r => r.sector)])).map((s) => (
                          <button
                            key={s}
                            onClick={() => setSectorFilter(s)}
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                              sectorFilter === s
                                ? 'border-[#6B3A1F] bg-[#6B3A1F] text-white'
                                : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#6B3A1F]/40'
                            }`}
                          >
                            {s === 'all' ? 'الكل' : s}
                          </button>
                        ))}
                      </>
                    )}
                    {live && (
                      <>
                        <select aria-label="الحالة" className={filterStyle} value={status} onChange={e => setStatus(e.target.value)}>
                          <option value="">كل الحالات</option>
                          {(['pending', 'revision_requested', 'field_verification'] as const).map(key =>
                            <option key={key} value={key}>{reviewLabels[key]}</option>)}
                        </select>
                        <select aria-label="درجة الضرر" className={filterStyle} value={level} onChange={e => setLevel(e.target.value)}>
                          <option value="">كل درجات الضرر</option>
                          <option value="null">غير محدد</option>
                          {Object.entries(levelLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                        </select>
                        <select aria-label="المنطقة" className={filterStyle} value={region} onChange={e => setRegion(e.target.value)}>
                          <option value="">كل المناطق</option>
                          {regions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                        </select>
                      </>
                    )}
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
          </div>

          {/* Select all */}
          {live && pending.data && (
            <span className="text-[10px] text-[#96754F]">{visibleAssessments.length} من {totalPending}</span>
          )}
          {!live && filtered.length > 0 && (
            <div className="flex items-center gap-2 px-1">
              <button
                onClick={handleSelectAll}
                className="flex items-center gap-1.5 text-[11px] font-bold text-[#96754F] transition hover:text-[#6B3A1F]"
              >
                {selectedIds.size === filtered.length ? (
                  <CheckSquare className="h-3.5 w-3.5 text-[#B87333]" />
                ) : (
                  <Square className="h-3.5 w-3.5" />
                )}
                تحديد الكل ({filtered.length})
              </button>
              <span className="text-[10px] text-[#96754F]">
                · {filtered.length} من {activeTab === 'gov' ? govReports.length : fieldReports.length}
              </span>
            </div>
          )}
        </motion.section>

        {/* ============ RESULTS ============ */}
        <section>
          <AnimatePresence mode="wait">
            {current.isPending || current.isError ? (
              <div role={current.isError ? 'alert' : 'status'} className="rounded-2xl border border-[#E5D5BF] bg-white p-12 text-center shadow-sm">
                {current.isPending ? (live ? 'جارٍ تحميل التقييمات...' : 'جارٍ تحميل التقارير...') : (
                  <>
                    <p className="mt-1 text-sm text-[#96754F]">{live ? 'تعذّر تحميل التقييمات المعلقة' : 'تعذّر تحميل التقارير'}</p>
                    <button onClick={() => void current.refetch()}
                      className="mt-4 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg">
                      إعادة المحاولة
                    </button>
                  </>
                )}
              </div>
            ) : live && visibleAssessments.length > 0 ? (
              <div key="pending" className="space-y-3">
                {pageCount > 1 && (
                  <nav aria-label="صفحات التقييمات" className="flex items-center justify-between gap-2 text-sm text-muted">
                    <button className={filterStyle} disabled={!currentPage} onClick={() => setPage(currentPage - 1)}>السابق</button>
                    <span aria-live="polite">صفحة {currentPage + 1} من {pageCount}</span>
                    <button className={filterStyle} disabled={currentPage + 1 >= pageCount} onClick={() => setPage(currentPage + 1)}>التالي</button>
                  </nav>
                )}
                {visibleAssessments.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(row =>
                  <AssessmentCard key={row.id} row={row} reduceMotion={reduceMotion} />)}
              </div>
            ) : !live && reports.length > 0 ? (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                {reports.map((report, idx) => (
                  <ReviewCard
                    key={report.id}
                    report={report}
                    index={idx}
                    reduceMotion={reduceMotion}
                    selected={selectedIds.has(report.id)}
                    onToggleSelect={() => toggleSelect(report.id)}
                    onAction={(action) => openAction(report, action)}
                    onVerify={readOnlyNotice}
                  />
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-2xl border border-[#E5D5BF] bg-white p-12 text-center shadow-sm"
              >
                <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#6B7A4A]/10 text-[#6B7A4A]">
                  <CheckCircle className="h-8 w-8" />
                </div>
                <h2 className="text-lg font-bold text-[#2D1B0E]">{live ? 'لا توجد تقارير معلقة' : 'لا توجد تقارير'}</h2>
                <p className="mt-1 text-sm text-[#96754F]">
                  {hasActiveFilters ? 'جرّب مسح الفلاتر' : live ? 'تمت مراجعة جميع التقارير' : '—'}
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="mt-4 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                  >
                    مسح الفلاتر
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* ============ NOTICE ============ */}
        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              role="status"
              className="fixed bottom-6 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-[#6B7A4A]/30 bg-white px-4 py-3 text-xs font-bold text-[#6B7A4A] shadow-xl"
            >
              <CheckCircle className="h-4 w-4 shrink-0" />
              <span>{notice}</span>
              <button
                onClick={() => setNotice('')}
                aria-label="إغلاق"
                className="ml-1 rounded p-0.5 text-[#96754F] transition hover:bg-[#FAF3E8]"
              >
                <X className="h-3 w-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ============ MODALS ============ */}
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
  icon: typeof Building2;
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
      {trend && (
        <div
          className="absolute inset-x-0 bottom-0 h-0.5"
          style={{ background: accent }}
        />
      )}
    </div>
  );
}