import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
  Download,
  TrendingUp,
  Undo2,
  Redo2,
  Target,
  Zap,
  LineChart,
  Table2,
  Copy,
  Check,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { approveScenario, createNotification, getPlanEngineers } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { planLabels, usePlanRegions, type PlanStatus } from './planRegions';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface PrioritiesPageProps {
  userRole: UserRole;
}

/* ============================================================
   Types
   ============================================================ */
const CRITERIA = ['damage', 'population', 'strategic', 'cost', 'accessibility'] as const;
type Criterion = (typeof CRITERIA)[number];
type Weights = Record<Criterion, number>;
type ViewMode = 'cards' | 'chart' | 'table';

interface PriorityZone {
  id: number;
  name: string;
  damage: number;
  population: number;
  strategic: number;
  cost: number;
  accessibility: number;
}

interface RankedZone extends PriorityZone {
  score: number;
  contributions: Record<Criterion, number>;
  rankChange?: number;
}

interface SensitivityItem {
  key: Criterion;
  label: string;
  low: number;
  high: number;
}

interface Recommendation {
  id: number;
  text: string;
  type: 'success' | 'warning' | 'info';
  icon: LucideIcon;
  label: string;
}

interface Scenario {
  id: string;
  label: string;
  description: string;
  icon: typeof Sparkles;
  weights: Weights;
  color: string;
}

/* ============================================================
   Data
   ============================================================ */
const INITIAL_ZONES: PriorityZone[] = [
  { id: 1, name: 'حي الجلوم - حلب', damage: 0.85, population: 0.9, strategic: 0.7, cost: 0.6, accessibility: 0.5 },
  { id: 2, name: 'حي القدم - دمشق', damage: 0.6, population: 0.75, strategic: 0.6, cost: 0.8, accessibility: 0.4 },
  { id: 3, name: 'حي الوعر - حمص', damage: 0.9, population: 0.65, strategic: 0.8, cost: 0.5, accessibility: 0.7 },
  { id: 4, name: 'حي دوما - ريف دمشق', damage: 0.5, population: 0.6, strategic: 0.5, cost: 0.9, accessibility: 0.6 },
  { id: 5, name: 'حي المدينة - إدلب', damage: 0.7, population: 0.55, strategic: 0.6, cost: 0.7, accessibility: 0.3 },
];

const DEFAULT_WEIGHTS: Weights = { damage: 30, population: 25, strategic: 20, cost: 15, accessibility: 10 };

const PRESETS: Scenario[] = [
  {
    id: 'balanced',
    label: 'متوازن',
    description: 'توزيع متساوٍ بين المعايير',
    icon: Target,
    weights: { damage: 20, population: 20, strategic: 20, cost: 20, accessibility: 20 },
    color: '#6B3A1F',
  },
  {
    id: 'rapid',
    label: 'تعافٍ سريع',
    description: 'تركيز على الضرر والسكان',
    icon: Zap,
    weights: { damage: 40, population: 30, strategic: 15, cost: 10, accessibility: 5 },
    color: '#B87333',
  },
  {
    id: 'strategic',
    label: 'استراتيجي',
    description: 'أولوية للأهمية والوصول',
    icon: Target,
    weights: { damage: 15, population: 20, strategic: 35, cost: 10, accessibility: 20 },
    color: '#6B7A4A',
  },
  {
    id: 'cost',
    label: 'كفاءة التكلفة',
    description: 'تركيز على ROI والتكلفة',
    icon: TrendingUp,
    weights: { damage: 20, population: 15, strategic: 15, cost: 40, accessibility: 10 },
    color: '#4A6372',
  },
  {
    id: 'access',
    label: 'سهولة الوصول',
    description: 'أولوية للوصول الميداني',
    icon: ArrowDown,
    weights: { damage: 15, population: 20, strategic: 15, cost: 10, accessibility: 40 },
    color: '#8B6F47',
  },
];

const CRITERIA_LABELS: Record<Criterion, string> = {
  damage: 'شدة الضرر',
  population: 'عدد السكان',
  strategic: 'الأهمية الاستراتيجية',
  cost: 'التكلفة / الفائدة',
  accessibility: 'سهولة الوصول',
};

const CRITERIA_COLORS: Record<Criterion, string> = {
  damage: '#B91C1C',
  population: '#4A6372',
  strategic: '#6B3A1F',
  cost: '#B87333',
  accessibility: '#6B7A4A',
};

const CRITERIA_ICONS: Record<Criterion, typeof AlertTriangle> = {
  damage: AlertTriangle,
  population: Sparkles,
  strategic: Target,
  cost: TrendingUp,
  accessibility: ArrowDown,
};

const RECOMMENDATIONS: Recommendation[] = [
  { id: 1, text: 'نوصي بالبدء بمشروع المياه في حي الجلوم — يخدم 45,000 شخصاً بتكلفة منخفضة.', type: 'success', icon: CheckCircle2, label: 'فرصة واعدة' },
  { id: 2, text: 'تحذير: مخاطر الوصول في حي الوعر قد تؤخر المشروع. فعّل التقييم عن بُعد قبل التنفيذ.', type: 'warning', icon: AlertTriangle, label: 'تنبيه ميداني' },
  { id: 3, text: 'اقتراح: راجع توزيع ميزانية الطرق والصحة في حي القدم مع الفريق المختص.', type: 'info', icon: Sparkles, label: 'فرصة تحسين' },
];

const STORAGE_KEY = 'emaar:priority-weights';

/* ============================================================
   Helpers
   ============================================================ */
const scoreZone = (zone: PriorityZone, weights: Weights) =>
  CRITERIA.reduce((sum, c) => sum + zone[c] * weights[c], 0) / 100;

const rankZones = (weights: Weights, previousRanks?: Map<number, number>): RankedZone[] =>
  INITIAL_ZONES.map((zone) => {
    const contributions = Object.fromEntries(
      CRITERIA.map((c) => [c, (zone[c] * weights[c]) / 100])
    ) as Record<Criterion, number>;
    return {
      ...zone,
      score: scoreZone(zone, weights),
      contributions,
      rankChange: previousRanks ? previousRanks.get(zone.id) : undefined,
    };
  }).sort((a, b) => b.score - a.score);

function varyWeight(weights: Weights, criterion: Criterion, delta: number): Weights {
  const next = { ...weights };
  const targetWeight = Math.max(0, Math.min(100, weights[criterion] + delta));
  const others = CRITERIA.filter((k) => k !== criterion);
  const prevOtherTotal = others.reduce((s, k) => s + weights[k], 0);
  const remaining = 100 - targetWeight;
  next[criterion] = targetWeight;

  if (prevOtherTotal === 0) {
    const base = Math.floor(remaining / others.length);
    let assigned = 0;
    others.forEach((k, i) => {
      const v = i === others.length - 1 ? remaining - assigned : base;
      next[k] = v;
      assigned += v;
    });
    return next;
  }

  let assigned = 0;
  others.forEach((k, i) => {
    const v = i === others.length - 1
      ? remaining - assigned
      : Math.round((weights[k] / prevOtherTotal) * remaining);
    next[k] = v;
    assigned += v;
  });
  return next;
}

/* ============================================================
   SensitivityModal
   ============================================================ */
function SensitivityModal({
  items,
  zoneName,
  reducedMotion,
  onClose,
}: {
  items: SensitivityItem[];
  zoneName: string;
  reducedMotion: boolean;
  onClose: () => void;
}) {
  const maxImpact = Math.max(0.1, ...items.flatMap((i) => [Math.abs(i.low), Math.abs(i.high)]));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sensitivity-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: reducedMotion ? 0 : 0.22 }}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#4A6372]/10 text-[#4A6372]">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <h2 id="sensitivity-title" className="text-lg font-extrabold text-[#2D1B0E]">
                تحليل حساسية الأولوية
              </h2>
              <p className="mt-0.5 text-xs text-[#96754F]">
                أثر تغيير وزن كل معيار بـ ±10 نقاط على تقييم {zoneName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 place-items-center rounded-lg text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF3E8] px-3 py-2 text-[10px]">
          <span className="font-bold text-[#2D1B0E]">تأثير متوقع على الدرجة</span>
          <div className="flex items-center gap-3 font-semibold">
            <span className="flex items-center gap-1 text-red-700">
              <span className="h-2 w-2 rounded-sm bg-red-500" />
              انخفاض
            </span>
            <span className="flex items-center gap-1 text-[#6B7A4A]">
              <span className="h-2 w-2 rounded-sm bg-[#6B7A4A]" />
              ارتفاع
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const neg = Math.max(0, -Math.min(item.low, item.high));
            const pos = Math.max(0, item.low, item.high);
            const negW = (neg / maxImpact) * 44;
            const posW = (pos / maxImpact) * 44;
            return (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.2, delay: idx * 0.04 }}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#2D1B0E]">{item.label}</span>
                  <span className="text-[10px] tabular-nums text-[#96754F]">
                    {item.low > 0 ? '+' : ''}{item.low.toFixed(1)} / {item.high > 0 ? '+' : ''}{item.high.toFixed(1)}
                  </span>
                </div>
                <div className="relative h-4 rounded-full bg-[#FAF3E8]" dir="ltr">
                  <span className="absolute inset-y-0 left-1/2 z-10 w-px bg-[#E5D5BF]" />
                  {negW > 0 && (
                    <motion.span
                      className="absolute inset-y-0.5 rounded-l-full bg-gradient-to-l from-red-500 to-red-600"
                      initial={{ width: 0 }}
                      animate={{ left: `${50 - negW}%`, width: `${negW}%` }}
                      transition={{ duration: reducedMotion ? 0 : 0.5, delay: idx * 0.03 }}
                    />
                  )}
                  {posW > 0 && (
                    <motion.span
                      className="absolute inset-y-0.5 rounded-r-full bg-gradient-to-r from-[#6B7A4A] to-[#8B6F47]"
                      initial={{ width: 0 }}
                      animate={{ left: '50%', width: `${posW}%` }}
                      transition={{ duration: reducedMotion ? 0 : 0.5, delay: idx * 0.03 }}
                    />
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#4A6372]/20 bg-[#4A6372]/5 p-3 text-[11px] leading-5 text-[#2D1B0E]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4A6372]" />
          التحليل استرشادي؛ يعيد توزيع بقية الأوزان للحفاظ على مجموع 100%.
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ============================================================
   ScenarioCard
   ============================================================ */
function ScenarioCard({
  title,
  description,
  weights,
  rankedZones,
  color,
  reducedMotion,
}: {
  title: string;
  description: string;
  weights: Weights;
  rankedZones: RankedZone[];
  color: string;
  reducedMotion: boolean;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-[#E5D5BF] bg-white p-4 shadow-sm"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-[#2D1B0E]">{title}</h3>
          <p className="mt-0.5 text-[10px] text-[#96754F]">{description}</p>
        </div>
        <span className="mt-1 h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
      </div>
      <div className="mb-3 flex flex-wrap gap-1">
        {CRITERIA.map((c) => (
          <span key={c} className="rounded-full bg-[#FAF3E8] px-2 py-0.5 text-[9px] font-semibold text-[#6B4A2E]">
            {CRITERIA_LABELS[c]} <b className="text-[#6B3A1F]">{weights[c]}%</b>
          </span>
        ))}
      </div>
      <ol className="space-y-1.5">
        {rankedZones.slice(0, 3).map((zone, i) => (
          <motion.li
            layout
            key={zone.id}
            className="flex items-center gap-2 rounded-lg bg-[#FAF3E8] px-2.5 py-1.5"
          >
            <span
              className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-[9px] font-extrabold text-white"
              style={{ backgroundColor: color }}
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-[#2D1B0E]">
              {zone.name}
            </span>
            <span className="text-[10px] font-extrabold tabular-nums text-[#6B3A1F]">
              {(zone.score * 100).toFixed(1)}%
            </span>
          </motion.li>
        ))}
      </ol>
    </motion.div>
  );
}

/* ============================================================
   Main
   ============================================================ */
interface Draft {
  id?: string;
  engineerId?: string;
  regionId: string;
  weights: Weights;
  status: PlanStatus;
}

function validWeights(value: Weights | undefined): value is Weights {
  return !!value && CRITERIA.every(key =>
    Number.isFinite(value[key]) && value[key] >= 0 && value[key] <= 100);
}

function readDraft(key: string): Draft | null {
  try {
    const plan = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (plan?.regionId && Object.hasOwn(planLabels, plan.status) && validWeights(plan.weights)) return plan;
  } catch {
    // A missing or unreadable draft cannot authorize approval.
  }
  return null;
}

export default function PrioritiesPage({ userRole }: PrioritiesPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  const { user } = useAuth();
  const userId = user?.id ?? '';
  const draftKey = STORAGE_KEY + ':draft:' + userId;
  const [plan, setPlan] = useState(() => readDraft(draftKey));
  const [regionId, setRegionId] = useState(plan?.regionId ?? '');
  const [busy, setBusy] = useState(false);
  const [selectedEngineer, setSelectedEngineer] = useState(plan?.engineerId ?? '');
  const engineers = useQuery({ queryKey: ['plan-engineers', userId], queryFn: getPlanEngineers, gcTime: 0 });
  const engineerId = selectedEngineer || engineers.data?.[0]?.id || '';
  const engineerReady = engineers.data?.some(row => row.id === engineerId);
  const [message, setMessage] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const regions = usePlanRegions(userId);
  const region = regions.data?.find(row => row.id === regionId);
  const locked = plan?.status === 'final_approved';

  const [weights, setWeights] = useState<Weights>(() => {
    try {
      if (plan) return plan.weights;
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY + ':' + userId) ?? localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (validWeights(saved)) return saved;
    } catch {
      /* ignore */
    }
    return DEFAULT_WEIGHTS;
  });

  const [history, setHistory] = useState<Weights[]>([]);
  const [future, setFuture] = useState<Weights[]>([]);
  const [previousRanks, setPreviousRanks] = useState<Map<number, number>>(() => {
    const initial = rankZones(DEFAULT_WEIGHTS);
    return new Map(initial.map((z, i) => [z.id, i]));
  });

  const [isRunning, setIsRunning] = useState(false);
  const [runComplete, setRunComplete] = useState(false);
  const [showScenarios, setShowScenarios] = useState(false);
  const [showSensitivity, setShowSensitivity] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [copied, setCopied] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  /* Persist weights */
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY + ':' + userId, JSON.stringify(weights));
    } catch {
      /* ignore */
    }
  }, [weights, userId]);

  /* Run simulation */
  useEffect(() => {
    if (!isRunning) return;
    const t = setTimeout(() => {
      setIsRunning(false);
      setRunComplete(true);
      setPreviousRanks(new Map(rankedZones.map((z, i) => [z.id, i])));
    }, 700);
    return () => clearTimeout(t);
  }, [isRunning]);

  const totalWeight = useMemo(
    () => CRITERIA.reduce((sum, key) => sum + weights[key], 0),
    [weights]
  );
  const weightsAreValid = Math.abs(totalWeight - 100) <= 0.01 + 1e-10;
  const saved = plan?.regionId === regionId && CRITERIA.every(key => plan.weights[key] === weights[key]);
  const needsAnalysis = !locked && !!region?.missing;
  const status: PlanStatus = needsAnalysis ? 'pending_analysis'
    : plan?.regionId === regionId ? plan.status : 'draft';
  const canEdit = !busy && (!plan || ['draft', 'pending_analysis', 'revision_requested'].includes(plan.status));
  const reason = locked ? 'الخطة معتمدة نهائياً.'
    : busy ? 'جارٍ تنفيذ الطلب…'
    : !canEdit ? 'لا يمكن اعتماد الخطة في حالتها الحالية.'
    : !weightsAreValid ? 'يجب أن يكون مجموع الأوزان 100٪.'
    : regions.isError ? 'تعذّر تحميل بيانات المنطقة. أعد المحاولة.'
    : regions.isFetching ? 'جارٍ التحقق من تحليل الأصول…'
    : !regions.data?.length ? 'لا توجد مناطق مرتبطة بأصول للتحقق منها.'
    : engineers.isError ? 'تعذّر تحميل المهندسين. أعد التحديث.'
    : !region ? 'اختر منطقة الخطة أولاً.'
    : !engineerReady ? 'اختر مهندساً نشطاً أولاً.'
    : needsAnalysis ? `لم يكتمل تحليل ${region.missing} من أصل ${region.total} في المنطقة.`
    : !saved || plan?.status !== 'draft' ? 'احفظ المنطقة والأوزان الحالية كمسودة أولاً.'
    : '';

  function saveDraft() {
    if (!canEdit || !region || !userId) return;
    try {
      const draft: Draft = { id: crypto.randomUUID(), regionId, weights, engineerId, status: 'draft' };
      localStorage.setItem(draftKey, JSON.stringify(draft));
      setPlan(draft);
      setMessage('تم حفظ المسودة على هذا الجهاز.');
    } catch {
      setMessage('تعذّر حفظ المسودة على هذا الجهاز.');
    }
  }

  async function confirmPlan() {
    dialog.current?.close();
    if (reason || busy || !region || !plan || !engineerId) return;
    setBusy(true);
    setMessage('جارٍ اعتماد الخطة…');
    try {
      // Upgrade older local drafts before posting so a retry uses the same UUID.
      const draft = { ...plan, id: plan.id ?? crypto.randomUUID(), engineerId };
      localStorage.setItem(draftKey, JSON.stringify(draft));
      setPlan(draft);
      const result = await approveScenario(draft.id, {
        region_pcode: region.id, weights: draft.weights, engineer: engineerId,
        scenario_name: 'خطة أولويات ' + region.label,
      });
      const approved = { ...draft, status: result.status };
      setPlan(approved);
      setMessage('تم اعتماد الخطة وإنشاء المشروع');
      try {
        localStorage.setItem(draftKey, JSON.stringify(approved));
      } catch {
        setMessage('تم اعتماد الخطة وإنشاء المشروع، وتعذّر تحديث النسخة المحلية.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذّر اعتماد الخطة.');
      void regions.refetch();
    } finally {
      setBusy(false);
    }
  }

  async function notifyEngineer() {
    if (!region || !needsAnalysis || busy || !engineerId) return;
    setBusy(true);
    setMessage('جارٍ إرسال الإشعار…');
    try {
      await createNotification({
        recipient: engineerId, related_region: region.id, notification_type: 'analysis_needed',
        message_content: `المنطقة ${region.label} تحتاج تحليل أضرار قبل اعتماد خطة الأولويات`,
      });
      setMessage('تم إرسال الإشعار للمهندس');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذّر إرسال الإشعار.');
    } finally {
      setBusy(false);
    }
  }

  function newPlan() {
    localStorage.removeItem(draftKey);
    setPlan(null);
    setRegionId('');
    setSelectedEngineer('');
    setHistory([]);
    setFuture([]);
    setMessage('');
  }

  const rankedZones = useMemo(() => {
    const zones = rankZones(weights);
    return zones.map((z) => {
      const prev = previousRanks.get(z.id);
      const current = zones.findIndex((x) => x.id === z.id);
      return {
        ...z,
        rankChange: prev !== undefined ? prev - current : undefined,
      };
    });
  }, [weights, previousRanks]);

  const scenarioComparisons = useMemo(
    () => [
      { title: 'الأوزان الحالية', description: 'الترتيب حسب إعداداتك', weights, color: '#6B3A1F', rankedZones },
      { title: 'التعافي السريع', description: 'تركيز أعلى على الضرر والسكان', weights: PRESETS[1].weights, color: '#B87333', rankedZones: rankZones(PRESETS[1].weights) },
    ],
    [weights, rankedZones]
  );

  const sensitivityItems = useMemo(() => {
    const top = rankedZones[0];
    if (!top) return [];
    const base = scoreZone(top, weights);
    return CRITERIA.map((c) => {
      const low = scoreZone(top, varyWeight(weights, c, -10));
      const high = scoreZone(top, varyWeight(weights, c, 10));
      return {
        key: c,
        label: CRITERIA_LABELS[c],
        low: (low - base) * 100,
        high: (high - base) * 100,
      };
    }).sort(
      (a, b) => Math.max(Math.abs(b.low), Math.abs(b.high)) - Math.max(Math.abs(a.low), Math.abs(a.high))
    );
  }, [rankedZones, weights]);

  /* Handlers */
  const applyWeights = useCallback(
    (next: Weights, presetId?: string) => {
      if (!canEdit) return;
      setMessage('');
      setHistory((h) => [...h.slice(-19), weights]);
      setFuture([]);
      setWeights(next);
      setRunComplete(false);
      setActivePreset(presetId ?? null);
    },
    [weights, canEdit]
  );

  const handleWeightChange = (key: Criterion, value: number) => {
    const next = { ...weights, [key]: value };
    applyWeights(next);
  };

  const handleApplyPreset = (preset: Scenario) => {
    applyWeights(preset.weights, preset.id);
    setTimeout(() => setIsRunning(true), 100);
  };

  const handleRun = () => {
    if (!weightsAreValid || isRunning) return;
    setRunComplete(false);
    setIsRunning(true);
  };

  const handleReset = () => {
    applyWeights(DEFAULT_WEIGHTS);
    setActivePreset(null);
  };

  const handleUndo = () => {
    if (!canEdit || history.length === 0) return;
    setMessage('');
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [weights, ...f]);
    setWeights(prev);
    setRunComplete(false);
  };

  const handleRedo = () => {
    if (!canEdit || future.length === 0) return;
    setMessage('');
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, weights]);
    setWeights(next);
    setRunComplete(false);
  };

  const handleExport = () => {
    const rows = [
      ['المنطقة', 'الدرجة', ...CRITERIA.map((c) => CRITERIA_LABELS[c])].join(','),
      ...rankedZones.map((z) =>
        [
          `"${z.name}"`,
          (z.score * 100).toFixed(1),
          ...CRITERIA.map((c) => (z.contributions[c] * 100).toFixed(1)),
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `priorities-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    const text = rankedZones
      .map((z, i) => `${i + 1}. ${z.name} — ${(z.score * 100).toFixed(1)}%`)
      .join('\n');
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const shortage = 100 - totalWeight;
  const canUndo = canEdit && history.length > 0;
  const canRedo = canEdit && future.length > 0;

  /* ============================================================
     Render
     ============================================================ */
  return (
    <MainLayout userRole={userRole}>
      <motion.div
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
          className="page-banner"
        >
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-10 h-56 w-56 rounded-full bg-[#E8B67A]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#E8B67A]">
                <Sparkles className="h-3.5 w-3.5" />
                تخطيط ذكي قائم على الأثر
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">ترتيب الأولويات</h1>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                وازن معايير التعافي وشاهد كيف يتغير ترتيب المناطق لحظياً.
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-center backdrop-blur">
              <p className="text-[10px] font-semibold text-white/60">مناطق ضمن التحليل</p>
              <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{INITIAL_ZONES.length}</p>
            </div>
          </div>
        </motion.header>

        <section aria-label="إجراءات الخطة" className="rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="plan-region" className="text-sm font-extrabold text-[#2D1B0E]">منطقة الخطة</label>
            <select id="plan-region" value={regionId} disabled={!canEdit || !regions.data?.length}
              onChange={event => { setRegionId(event.target.value); setMessage(''); }}
              className="h-10 min-w-0 max-w-full flex-1 basis-44 rounded-lg border border-[#E5D5BF] bg-white px-2 text-xs text-[#6B4A2E]">
              <option value="">اختر منطقة</option>
              {regions.data?.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}
            </select>
            <button type="button" aria-label="تحديث بيانات الأصول" title="تحديث بيانات الأصول"
              disabled={busy || regions.isFetching} onClick={() => { setMessage(''); void regions.refetch(); void engineers.refetch(); }}
              className="rounded-lg border border-line p-2 text-muted hover:bg-canvas">
              <RefreshCw className={regions.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            </button>
            <label htmlFor="plan-engineer" className="text-xs font-bold text-[#6B4A2E]">المهندس المسؤول</label>
            <select id="plan-engineer" value={engineerId} disabled={!canEdit || !engineers.data?.length}
              onChange={event => { setSelectedEngineer(event.target.value); setMessage(''); }}
              className="h-10 min-w-0 max-w-full rounded-lg border border-[#E5D5BF] bg-white px-2 text-xs text-[#6B4A2E]">
              {!engineerId && <option value="">{engineers.isPending ? 'جارٍ التحميل…' : 'اختر مهندساً'}</option>}
              {engineers.data?.map(row => <option key={row.id} value={row.id}>{row.username}</option>)}
            </select>
            {locked && <button type="button" className="text-xs font-bold text-brand" onClick={newPlan}>خطة جديدة</button>}
            <span data-status={status} className={`rounded-full px-3 py-1 text-xs font-bold ${
              locked ? 'bg-[#6B7A4A]/15 text-[#6B7A4A]' :
              needsAnalysis ? 'bg-[#E8B67A]/30 text-[#6B3A1F]' :
              status === 'revision_requested' ? 'bg-[#B87333]/15 text-[#8B4513]' : 'bg-[#FAF3E8] text-[#6B4A2E]'
            }`}>{planLabels[status]}</span>
            <button type="button" disabled={!canEdit || !region || regions.isError || regions.isFetching}
              onClick={saveDraft} className="rounded-lg border border-line px-3 py-2.5 text-xs font-bold text-brand-deep hover:bg-canvas disabled:opacity-50">
              حفظ المسودة
            </button>
            {needsAnalysis && (
              <button type="button" onClick={notifyEngineer} disabled={busy || !engineerReady || regions.isError || regions.isFetching}
                className="rounded-lg border border-[#4A6372]/30 bg-[#4A6372]/10 px-3 py-2.5 text-xs font-bold text-[#4A6372]">
                إرسال إشعار للمهندس المدني
              </button>
            )}
            <button type="button" disabled={Boolean(reason)} title={reason || undefined} aria-describedby="plan-hint"
              onClick={() => { setMessage(''); dialog.current?.showModal(); }}
              className="rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-50">
              اعتماد الخطة وإنشاء المشروع
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" role="status">
            <span id="plan-hint">{reason || `تم تحليل جميع أصول المنطقة (${region?.total}). المسودة جاهزة للاعتماد.`}</span>
            {message && <span className="font-bold text-brand-deep">{message}</span>}
          </div>
          <dialog ref={dialog} aria-labelledby="plan-confirm" dir="rtl"
            className="m-auto w-[min(90vw,28rem)] rounded-2xl border border-line bg-white p-6 text-ink shadow-lg backdrop:bg-black/50">
            <h2 id="plan-confirm" className="text-base font-extrabold">هل أنت متأكد من اعتماد الخطة وإنشاء المشروع؟</h2>
            <p className="mt-2 text-sm text-muted">{region?.label} · {engineers.data?.find(row => row.id === engineerId)?.username} · مجموع الأوزان {totalWeight}٪</p>
            {reason && <p className="mt-2 text-xs text-muted">{reason}</p>}
            <div className="mt-5 flex justify-end gap-2 text-sm font-bold">
              <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-line px-4 py-2">إلغاء</button>
              <button type="button" onClick={confirmPlan} disabled={Boolean(reason)}
                className="rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-white disabled:opacity-50">تأكيد الاعتماد</button>
            </div>
          </dialog>
        </section>

        {/* ============ PRESETS BAR ============ */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="overflow-x-auto"
        >
          <div className="flex min-w-max gap-2">
            {PRESETS.map((preset) => {
              const Icon = preset.icon;
              const active = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleApplyPreset(preset)}
                  disabled={!canEdit}
                  className={`group flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-[#B87333] bg-[#B87333]/10 text-[#6B3A1F] shadow-sm'
                      : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40 hover:bg-[#FAF3E8]'
                  }`}
                >
                  <span
                    className="grid h-6 w-6 place-items-center rounded-lg"
                    style={{ backgroundColor: `${preset.color}20`, color: preset.color }}
                  >
                    <Icon className="h-3 w-3" />
                  </span>
                  <div className="text-right">
                    <p className="text-[11px] font-extrabold">{preset.label}</p>
                    <p className="text-[9px] font-normal text-[#96754F]">{preset.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </motion.section>

        {/* ============ MAIN GRID ============ */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(300px,0.85fr)_minmax(0,1.15fr)]">
          {/* ========== LEFT: Weights ========== */}
          <motion.div variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }} className="space-y-3">
            <div className="rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold text-[#96754F]">معايير التقييم</p>
                  <h2 className="mt-0.5 text-base font-extrabold text-[#2D1B0E]">أوزان الأولوية</h2>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={handleUndo}
                    disabled={!canUndo}
                    className="grid h-7 w-7 place-items-center rounded text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F] disabled:opacity-30"
                    aria-label="تراجع"
                    title="تراجع (Ctrl+Z)"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={handleRedo}
                    disabled={!canRedo}
                    className="grid h-7 w-7 place-items-center rounded text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F] disabled:opacity-30"
                    aria-label="إعادة"
                    title="إعادة (Ctrl+Y)"
                  >
                    <Redo2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {CRITERIA.map((key) => {
                  const Icon = CRITERIA_ICONS[key];
                  return (
                    <div key={key}>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor={`w-${key}`}
                          className="flex items-center gap-1.5 text-[11px] font-bold text-[#2D1B0E]"
                        >
                          <Icon
                            className="h-3 w-3"
                            style={{ color: CRITERIA_COLORS[key] }}
                          />
                          {CRITERIA_LABELS[key]}
                        </label>
                        <motion.span
                          key={`${key}-${weights[key]}`}
                          initial={{ opacity: 0.5, y: 2 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="rounded-md bg-[#FAF3E8] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-[#6B3A1F]"
                        >
                          {weights[key]}%
                        </motion.span>
                      </div>
                      <input
                        id={`w-${key}`}
                        type="range"
                        disabled={!canEdit}
                        min={0}
                        max={100}
                        step={1}
                        value={weights[key]}
                        aria-label={`${CRITERIA_LABELS[key]}: ${weights[key]} بالمئة`}
                        onChange={(e) => handleWeightChange(key, Number(e.target.value))}
                        className="priorities-range w-full cursor-pointer"
                        style={{
                          background: `linear-gradient(to left, ${CRITERIA_COLORS[key]} 0%, ${CRITERIA_COLORS[key]}40 100%)`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Total */}
              <div className="mt-4 border-t border-[#E5D5BF]/60 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#2D1B0E]">إجمالي الأوزان</span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                      weightsAreValid
                        ? 'bg-[#6B7A4A]/15 text-[#6B7A4A]'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        weightsAreValid ? 'bg-[#6B7A4A]' : 'bg-red-500'
                      }`}
                    />
                    {totalWeight}%
                    <span className="text-[9px] opacity-70">
                      {weightsAreValid ? 'متوازن' : 'غير متوازن'}
                    </span>
                  </span>
                </div>
                <AnimatePresence>
                  {!weightsAreValid && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-1.5 overflow-hidden text-[10px] text-red-700"
                    >
                      {shortage > 0
                        ? `متبقٍ ${shortage}% للوصول إلى 100%.`
                        : `تجاوزت المجموع بمقدار ${Math.abs(shortage)}%.`}
                    </motion.p>
                  )}
                </AnimatePresence>

                <div className="mt-3 flex gap-2">
                  <button
                    onClick={handleRun}
                    disabled={!weightsAreValid || isRunning}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-50"
                  >
                    {isRunning ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        جارٍ إعادة الترتيب...
                      </>
                    ) : runComplete ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        تم التحديث
                      </>
                    ) : (
                      <>
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        تطبيق
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleReset}
                    disabled={!canEdit}
                    aria-label="إعادة افتراضية"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#E5D5BF] bg-white text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
                    title="إعادة افتراضية"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Sensitivity button */}
            <button
              onClick={() => setShowSensitivity(true)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#E5D5BF] bg-white px-3.5 py-2.5 text-xs font-bold text-[#2D1B0E] shadow-sm transition hover:border-[#4A6372]/40 hover:bg-[#4A6372]/5"
            >
              <span className="flex items-center gap-2">
                <BarChart3 className="h-3.5 w-3.5 text-[#4A6372]" />
                تحليل الحساسية
              </span>
              <span className="text-[10px] font-normal text-[#96754F]">Tornado Chart</span>
            </button>
          </motion.div>

          {/* ========== RIGHT: Results ========== */}
          <motion.div variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }} className="min-w-0 space-y-3">
            {/* Recommendations */}
            <div className="rounded-2xl border border-[#E5D5BF] bg-gradient-to-br from-white to-[#FAF3E8] p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E8B67A]/30 text-[#8B6F47]">
                    <Lightbulb className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold text-[#96754F]">قراءة ذكية</p>
                    <h2 className="text-sm font-extrabold text-[#2D1B0E]">التوصيات الذكية</h2>
                  </div>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold text-[#96754F]">
                  {RECOMMENDATIONS.length}
                </span>
              </div>
              <div className="space-y-2">
                {RECOMMENDATIONS.map((r) => {
                  const Icon = r.icon;
                  const tone = {
                    success: 'border-[#6B7A4A]/30 bg-[#6B7A4A]/5',
                    warning: 'border-red-200 bg-red-50',
                    info: 'border-[#4A6372]/30 bg-[#4A6372]/5',
                  }[r.type];
                  const iconTone = {
                    success: 'text-[#6B7A4A]',
                    warning: 'text-red-600',
                    info: 'text-[#4A6372]',
                  }[r.type];
                  return (
                    <motion.div
                      key={r.id}
                      whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${tone}`}
                    >
                      <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${iconTone}`} />
                      <div className="min-w-0">
                        <p className="mb-0.5 text-[9px] font-extrabold uppercase tracking-wider opacity-70">
                          {r.label}
                        </p>
                        <p className="text-[11px] leading-5 text-[#2D1B0E]">{r.text}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold text-[#96754F]">تخصيص الموارد</p>
                <h2 className="text-base font-extrabold text-[#2D1B0E]">المناطق حسب الأولوية</h2>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5 rounded-lg border border-[#E5D5BF] bg-white p-0.5">
                  {[
                    { id: 'cards' as const, icon: SlidersHorizontal, label: 'بطاقات' },
                    { id: 'chart' as const, icon: LineChart, label: 'مخطط' },
                    { id: 'table' as const, icon: Table2, label: 'جدول' },
                  ].map((v) => {
                    const Icon = v.icon;
                    const active = viewMode === v.id;
                    return (
                      <button
                        key={v.id}
                        onClick={() => setViewMode(v.id)}
                        className={`grid h-7 w-7 place-items-center rounded transition ${
                          active ? 'bg-[#6B3A1F] text-white' : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                        }`}
                        aria-label={v.label}
                        aria-pressed={active}
                        title={v.label}
                      >
                        <Icon className="h-3 w-3" />
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={handleCopy}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-[#E5D5BF] bg-white text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
                  title={copied ? 'تم النسخ' : 'نسخ الترتيب'}
                  aria-label="نسخ الترتيب"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#6B7A4A]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  onClick={handleExport}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-[#E5D5BF] bg-white text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
                  title="تصدير CSV"
                  aria-label="تصدير CSV"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setShowScenarios((v) => !v)}
                  className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[10px] font-bold transition ${
                    showScenarios
                      ? 'border-[#6B3A1F] bg-[#6B3A1F] text-white'
                      : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:bg-[#FAF3E8]'
                  }`}
                  aria-pressed={showScenarios}
                >
                  <BarChart3 className="h-3 w-3" />
                  سيناريوهات
                </button>
              </div>
            </div>

            {/* Scenario comparison */}
            <AnimatePresence initial={false}>
              {showScenarios && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {scenarioComparisons.map((s) => (
                      <ScenarioCard
                        key={s.title}
                        {...s}
                        reducedMotion={shouldReduceMotion}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Results */}
            <AnimatePresence mode="wait">
              {viewMode === 'cards' && (
                <motion.div
                  key="cards"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-2"
                >
                  {rankedZones.map((zone, idx) => (
                    <ZoneCard
                      key={zone.id}
                      zone={zone}
                      index={idx}
                      reducedMotion={shouldReduceMotion}
                    />
                  ))}
                </motion.div>
              )}
              {viewMode === 'chart' && (
                <motion.div
                  key="chart"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm"
                >
                  <ZoneChart zones={rankedZones} />
                </motion.div>
              )}
              {viewMode === 'table' && (
                <motion.div
                  key="table"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <ZoneTable zones={rankedZones} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* ============ SENSITIVITY MODAL ============ */}
        <AnimatePresence>
          {showSensitivity && (
            <SensitivityModal
              items={sensitivityItems}
              zoneName={rankedZones[0]?.name ?? 'المنطقة الأولى'}
              reducedMotion={shouldReduceMotion}
              onClose={() => setShowSensitivity(false)}
            />
          )}
        </AnimatePresence>
      </motion.div>

      <style>{`
        .priorities-range {
          appearance: none;
          -webkit-appearance: none;
          height: 6px;
          border-radius: 9999px;
          outline: none;
        }
        .priorities-range::-webkit-slider-thumb {
          appearance: none;
          width: 16px;
          height: 16px;
          border: 2px solid white;
          border-radius: 50%;
          background: #6B3A1F;
          box-shadow: 0 0 0 2px #6B3A1F, 0 2px 8px rgb(107 58 31 / 40%);
          cursor: grab;
          transition: transform 150ms ease;
        }
        .priorities-range::-webkit-slider-thumb:active {
          cursor: grabbing;
          transform: scale(1.15);
        }
        .priorities-range::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border: 2px solid white;
          border-radius: 50%;
          background: #6B3A1F;
          box-shadow: 0 0 0 2px #6B3A1F;
          cursor: grab;
        }
      `}</style>
    </MainLayout>
  );
}

/* ============================================================
   ZoneCard
   ============================================================ */
function ZoneCard({
  zone,
  index,
  reducedMotion,
}: {
  zone: RankedZone;
  index: number;
  reducedMotion: boolean;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ layout: { type: 'spring', stiffness: 320, damping: 30 } }}
      whileHover={reducedMotion ? undefined : { y: -2 }}
      className="relative overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white p-3.5 shadow-sm transition hover:border-[#B87333] hover:shadow-md"
    >
      {index === 0 && (
        <span className="absolute inset-y-0 right-0 w-1 bg-gradient-to-b from-[#E8B67A] to-[#B87333]" />
      )}

      <div className="flex items-start gap-3">
        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-extrabold text-white shadow-sm ${
            index === 0
              ? 'bg-gradient-to-br from-[#E8B67A] to-[#B87333]'
              : index === 1
              ? 'bg-[#6B3A1F]'
              : 'bg-[#E5D5BF] text-[#6B4A2E]'
          }`}
        >
          {String(index + 1).padStart(2, '0')}
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-extrabold text-[#2D1B0E]">{zone.name}</h3>
                {zone.rankChange !== undefined && zone.rankChange !== 0 && (
                  <span
                    className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                      zone.rankChange > 0
                        ? 'bg-[#6B7A4A]/15 text-[#6B7A4A]'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {zone.rankChange > 0 ? (
                      <ArrowUp className="h-2 w-2" />
                    ) : (
                      <ArrowDown className="h-2 w-2" />
                    )}
                    {Math.abs(zone.rankChange)}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[10px] text-[#96754F]">درجة الأولوية الموزونة</p>
            </div>
            <span className="flex items-center gap-1 rounded-lg bg-[#E8B67A]/20 px-2 py-1 text-[#6B3A1F]">
              <Award className="h-3 w-3" />
              <span className="text-xs font-extrabold tabular-nums">
                {(zone.score * 100).toFixed(1)}%
              </span>
            </span>
          </div>

          <div className="space-y-1.5">
            {CRITERIA.map((key) => (
              <div key={key} className="flex items-center gap-2">
                <span className="w-20 shrink-0 truncate text-[9px] font-semibold text-[#96754F]">
                  {CRITERIA_LABELS[key]}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#FAF3E8]">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: CRITERIA_COLORS[key] }}
                    initial={{ width: 0 }}
                    animate={{ width: `${zone.contributions[key] * 100}%` }}
                    transition={{ duration: reducedMotion ? 0 : 0.5, ease: 'easeOut' }}
                  />
                </div>
                <span className="w-8 text-left text-[9px] font-bold tabular-nums text-[#96754F]">
                  {(zone.contributions[key] * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ============================================================
   ZoneChart
   ============================================================ */
function ZoneChart({ zones }: { zones: RankedZone[] }) {
  const maxScore = Math.max(...zones.map((z) => z.score), 0.01);
  return (
    <div>
      <h3 className="mb-3 text-sm font-extrabold text-[#2D1B0E]">مقارنة الدرجات</h3>
      <div className="space-y-2">
        {zones.map((zone, idx) => (
          <div key={zone.id}>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="font-bold text-[#2D1B0E]">{zone.name}</span>
              <span className="tabular-nums text-[#6B3A1F]">
                {(zone.score * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#FAF3E8]">
              <motion.div
                className="h-full rounded-full"
                style={{
                  background:
                    idx === 0
                      ? 'linear-gradient(to left, #B87333, #E8B67A)'
                      : idx === 1
                      ? 'linear-gradient(to left, #6B3A1F, #8B4513)'
                      : '#96754F',
                }}
                initial={{ width: 0 }}
                animate={{ width: `${(zone.score / maxScore) * 100}%` }}
                transition={{ duration: 0.7, ease: 'easeOut', delay: idx * 0.05 }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   ZoneTable
   ============================================================ */
function ZoneTable({ zones }: { zones: RankedZone[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead className="bg-[#FAF3E8]">
            <tr>
              <th className="px-3 py-2.5 text-[10px] font-bold text-[#96754F]">#</th>
              <th className="px-3 py-2.5 text-[10px] font-bold text-[#96754F]">المنطقة</th>
              <th className="px-3 py-2.5 text-[10px] font-bold text-[#96754F]">الدرجة</th>
              {CRITERIA.map((c) => (
                <th key={c} className="px-3 py-2.5 text-[10px] font-bold text-[#96754F]">
                  {CRITERIA_LABELS[c]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {zones.map((z, idx) => (
              <tr key={z.id} className="border-t border-[#E5D5BF]/60 hover:bg-[#FAF3E8]/60">
                <td className="px-3 py-2 text-[10px] font-bold text-[#96754F] tabular-nums">
                  {idx + 1}
                </td>
                <td className="px-3 py-2 text-xs font-bold text-[#2D1B0E]">{z.name}</td>
                <td className="px-3 py-2 text-xs font-extrabold text-[#6B3A1F] tabular-nums">
                  {(z.score * 100).toFixed(1)}%
                </td>
                {CRITERIA.map((c) => (
                  <td
                    key={c}
                    className="px-3 py-2 text-[10px] text-[#6B4A2E] tabular-nums"
                  >
                    {(z.contributions[c] * 100).toFixed(1)}%
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}