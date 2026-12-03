import { useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface PrioritiesPageProps {
  userRole: UserRole;
}

const criteria = ['damage', 'population', 'strategic', 'cost', 'accessibility'] as const;
type Criterion = (typeof criteria)[number];
type Weights = Record<Criterion, number>;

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
}

interface SensitivityItem {
  key: Criterion;
  label: string;
  low: number;
  high: number;
}

type RecommendationType = 'success' | 'warning' | 'info';

interface Recommendation {
  id: number;
  text: string;
  type: RecommendationType;
}

const initialZones: PriorityZone[] = [
  { id: 1, name: 'حي الجلوم - حلب', damage: 0.85, population: 0.9, strategic: 0.7, cost: 0.6, accessibility: 0.5 },
  { id: 2, name: 'حي القدم - دمشق', damage: 0.6, population: 0.75, strategic: 0.6, cost: 0.8, accessibility: 0.4 },
  { id: 3, name: 'حي الوعر - حمص', damage: 0.9, population: 0.65, strategic: 0.8, cost: 0.5, accessibility: 0.7 },
  { id: 4, name: 'حي دوما - ريف دمشق', damage: 0.5, population: 0.6, strategic: 0.5, cost: 0.9, accessibility: 0.6 },
  { id: 5, name: 'حي المدينة - إدلب', damage: 0.7, population: 0.55, strategic: 0.6, cost: 0.7, accessibility: 0.3 },
];

const defaultWeights: Weights = {
  damage: 30,
  population: 25,
  strategic: 20,
  cost: 15,
  accessibility: 10,
};

const rapidRecoveryWeights: Weights = {
  damage: 40,
  population: 30,
  strategic: 15,
  cost: 10,
  accessibility: 5,
};

const criteriaLabels: Record<Criterion, string> = {
  damage: 'شدة الضرر',
  population: 'عدد السكان',
  strategic: 'الأهمية الاستراتيجية',
  cost: 'التكلفة / الفائدة',
  accessibility: 'سهولة الوصول',
};

const criteriaColors: Record<Criterion, string> = {
  damage: '#B85C4A',
  population: '#6B8E9E',
  strategic: '#5A7888',
  cost: '#B5654A',
  accessibility: '#7A8B5A',
};

const recommendationStyles: Record<RecommendationType, string> = {
  success: 'border-emerald-200 bg-gradient-to-l from-emerald-50 to-white text-emerald-900',
  warning: 'border-rose-200 bg-gradient-to-l from-rose-50 to-white text-rose-900',
  info: 'border-blue-200 bg-gradient-to-l from-blue-50 to-white text-blue-900',
};

const initialRecommendations: Recommendation[] = [
  { id: 1, text: 'نوصي بالبدء بمشروع المياه في حي الجلوم — يخدم 45,000 شخصاً بتكلفة منخفضة.', type: 'success' },
  { id: 2, text: 'تحذير: مخاطر الوصول في حي الوعر قد تؤخر المشروع. فعّل التقييم عن بُعد قبل التنفيذ.', type: 'warning' },
  { id: 3, text: 'اقتراح: راجع توزيع ميزانية الطرق والصحة في حي القدم مع الفريق المختص.', type: 'info' },
];

const pageVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.32 } },
};

function getScore(zone: PriorityZone, weights: Weights) {
  return criteria.reduce((sum, criterion) => sum + zone[criterion] * weights[criterion], 0) / 100;
}

function rankZones(weights: Weights): RankedZone[] {
  return initialZones.map((zone) => {
    const contributions = Object.fromEntries(
      criteria.map((criterion) => [criterion, zone[criterion] * weights[criterion] / 100]),
    ) as Record<Criterion, number>;

    return { ...zone, score: getScore(zone, weights), contributions };
  }).sort((a, b) => b.score - a.score);
}

function varyWeight(weights: Weights, criterion: Criterion, delta: number): Weights {
  const nextWeights = { ...weights };
  const targetWeight = Math.max(0, Math.min(100, weights[criterion] + delta));
  const otherCriteria = criteria.filter((key) => key !== criterion);
  const previousOtherTotal = otherCriteria.reduce((sum, key) => sum + weights[key], 0);
  const remaining = 100 - targetWeight;
  nextWeights[criterion] = targetWeight;

  if (previousOtherTotal === 0) {
    const baseShare = Math.floor(remaining / otherCriteria.length);
    let assigned = 0;
    otherCriteria.forEach((key, index) => {
      const value = index === otherCriteria.length - 1 ? remaining - assigned : baseShare;
      nextWeights[key] = value;
      assigned += value;
    });
    return nextWeights;
  }

  let assigned = 0;
  otherCriteria.forEach((key, index) => {
    const value = index === otherCriteria.length - 1
      ? remaining - assigned
      : Math.round((weights[key] / previousOtherTotal) * remaining);
    nextWeights[key] = value;
    assigned += value;
  });
  return nextWeights;
}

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
  const maxImpact = Math.max(0.1, ...items.flatMap((item) => [Math.abs(item.low), Math.abs(item.high)]));

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#3E2A20]/55 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sensitivity-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[26px] border border-white/70 bg-white p-5 shadow-2xl shadow-black/20 sm:p-7"
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: reducedMotion ? 0 : 0.22 }}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-700">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <h2 id="sensitivity-title" className="text-xl font-extrabold text-[#3E2A20]">تحليل حساسية الأولوية</h2>
              <p className="mt-1 text-xs leading-5 text-[#7B5B4A]">
                أثر تغيير وزن كل معيار بمقدار ±10 نقاط على تقييم {zoneName}.
              </p>
            </div>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="إغلاق تحليل الحساسية"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#7B5B4A] transition hover:bg-[#FAF6F0] hover:text-[#4D5938]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FAF6F0] px-4 py-3 text-xs">
          <span className="font-bold text-[#4D5938]">تأثير متوقع على درجة الأولوية</span>
          <div className="flex items-center gap-3 text-[10px] font-semibold">
            <span className="flex items-center gap-1.5 text-rose-700"><i className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> انخفاض</span>
            <span className="flex items-center gap-1.5 text-emerald-700"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> ارتفاع</span>
          </div>
        </div>

        <div className="space-y-4">
          {items.map((item, index) => {
            const negativeImpact = Math.max(0, -Math.min(item.low, item.high));
            const positiveImpact = Math.max(0, item.low, item.high);
            const negativeWidth = (negativeImpact / maxImpact) * 44;
            const positiveWidth = (positiveImpact / maxImpact) * 44;
            return (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.25, delay: reducedMotion ? 0 : index * 0.05 }}
              >
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#4D5938]">{item.label}</span>
                  <span className="text-[10px] tabular-nums text-[#7B5B4A]">
                    {item.low > 0 ? '+' : ''}{item.low.toFixed(1)} / {item.high > 0 ? '+' : ''}{item.high.toFixed(1)} نقطة
                  </span>
                </div>
                <div className="relative h-5 rounded-full bg-[#FAF6F0]" dir="ltr">
                  <span className="absolute inset-y-0 left-1/2 z-10 w-px bg-[#E5D9CC]" />
                  {negativeWidth > 0 && (
                    <motion.span
                      className="absolute inset-y-1 rounded-l-full bg-gradient-to-l from-rose-400 to-rose-600"
                      initial={{ width: 0 }}
                      animate={{ left: `${50 - negativeWidth}%`, width: `${negativeWidth}%` }}
                      transition={{ duration: reducedMotion ? 0 : 0.55, delay: reducedMotion ? 0 : index * 0.04 }}
                    />
                  )}
                  {positiveWidth > 0 && (
                    <motion.span
                      className="absolute inset-y-1 rounded-r-full bg-gradient-to-r from-emerald-500 to-emerald-300"
                      initial={{ width: 0 }}
                      animate={{ left: '50%', width: `${positiveWidth}%` }}
                      transition={{ duration: reducedMotion ? 0 : 0.55, delay: reducedMotion ? 0 : index * 0.04 }}
                    />
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-6 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-[11px] leading-5 text-blue-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          التحليل استرشادي؛ يعيد توزيع بقية الأوزان للحفاظ على مجموع 100%.
        </div>
      </motion.div>
    </motion.div>
  );
}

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
      initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.3 }}
      className="rounded-2xl border border-[#F5EFE7] bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-[#4D5938]">{title}</h3>
          <p className="mt-1 text-[10px] leading-4 text-[#7B5B4A]">{description}</p>
        </div>
        <span className="mt-1 h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {criteria.map((criterion) => (
          <span key={criterion} className="rounded-full bg-[#FAF6F0] px-2 py-1 text-[9px] font-semibold text-[#7B5B4A]">
            {criteriaLabels[criterion]} <b className="text-[#4D5938]">{weights[criterion]}٪</b>
          </span>
        ))}
      </div>
      <ol className="space-y-2">
        {rankedZones.slice(0, 3).map((zone, index) => (
          <motion.li layout key={zone.id} className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0] px-3 py-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg text-[10px] font-extrabold text-white" style={{ backgroundColor: color }}>
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-[#4D5938]">{zone.name}</span>
            <span className="text-[10px] font-extrabold tabular-nums text-[#4D5938]">{(zone.score * 100).toFixed(1)}٪</span>
          </motion.li>
        ))}
      </ol>
    </motion.div>
  );
}

export default function PrioritiesPage({ userRole }: PrioritiesPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const [weights, setWeights] = useState<Weights>(defaultWeights);
  const [isRunning, setIsRunning] = useState(false);
  const [runComplete, setRunComplete] = useState(false);
  const [showScenarios, setShowScenarios] = useState(false);
  const [showSensitivity, setShowSensitivity] = useState(false);

  const totalWeight = useMemo(
    () => Object.values(weights).reduce((sum, value) => sum + value, 0),
    [weights],
  );
  const weightsAreValid = totalWeight === 100;
  const rankedZones = useMemo(() => rankZones(weights), [weights]);
  const scenarioComparisons = useMemo(() => [
    { title: 'الأوزان الحالية', description: 'الترتيب حسب إعداداتك الحالية', weights, color: '#3E2A20', rankedZones },
    {
      title: 'التعافي السريع',
      description: 'تركيز أعلى على الضرر والسكان',
      weights: rapidRecoveryWeights,
      color: '#8D6032',
      rankedZones: rankZones(rapidRecoveryWeights),
    },
  ], [weights, rankedZones]);

  const sensitivityItems = useMemo(() => {
    const topZone = rankedZones[0];
    if (!topZone) return [];
    const baseScore = getScore(topZone, weights);
    return criteria.map((criterion) => {
      const lowerScore = getScore(topZone, varyWeight(weights, criterion, -10));
      const higherScore = getScore(topZone, varyWeight(weights, criterion, 10));
      return {
        key: criterion,
        label: criteriaLabels[criterion],
        low: (lowerScore - baseScore) * 100,
        high: (higherScore - baseScore) * 100,
      };
    }).sort((a, b) => Math.max(Math.abs(b.low), Math.abs(b.high)) - Math.max(Math.abs(a.low), Math.abs(a.high)));
  }, [rankedZones, weights]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const timeout = window.setTimeout(() => {
      setIsRunning(false);
      setRunComplete(true);
    }, 850);
    return () => window.clearTimeout(timeout);
  }, [isRunning]);

  const handleWeightChange = (key: Criterion, value: number) => {
    setWeights((previous) => ({ ...previous, [key]: value }));
    setRunComplete(false);
  };

  const handleRunAlgorithm = () => {
    if (!weightsAreValid || isRunning) return;
    setRunComplete(false);
    setIsRunning(true);
  };

  const handleReset = () => {
    setWeights(defaultWeights);
    setRunComplete(false);
  };

  const shortage = 100 - totalWeight;
  const recommendations: Array<Recommendation & { icon: LucideIcon; label: string }> = [
    { ...initialRecommendations[0], icon: CheckCircle2, label: 'فرصة واعدة' },
    { ...initialRecommendations[1], icon: AlertTriangle, label: 'تنبيه ميداني' },
    { ...initialRecommendations[2], icon: Sparkles, label: 'فرصة تحسين' },
  ];

  return (
    <MainLayout userRole={userRole}>
      <style>{`
        .priorities-range {
          appearance: none;
          -webkit-appearance: none;
          height: 8px;
          border-radius: 9999px;
          background: linear-gradient(to left, #5C4033 0%, #B5654A 100%);
          outline: none;
        }
        .priorities-range::-webkit-slider-thumb {
          appearance: none;
          -webkit-appearance: none;
          width: 19px;
          height: 19px;
          border: 3px solid white;
          border-radius: 50%;
          background: #B5654A;
          box-shadow: 0 0 0 2px #5C4033, 0 0 14px rgb(181 101 74 / 65%);
          cursor: grab;
          transition: box-shadow 180ms ease, transform 180ms ease;
        }
        .priorities-range:active::-webkit-slider-thumb {
          transform: scale(1.12);
          cursor: grabbing;
        }
        .priorities-range::-moz-range-track {
          height: 8px;
          border-radius: 9999px;
          background: linear-gradient(to left, #5C4033 0%, #B5654A 100%);
        }
        .priorities-range::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border: 3px solid white;
          border-radius: 50%;
          background: #B5654A;
          box-shadow: 0 0 0 2px #5C4033, 0 0 14px rgb(181 101 74 / 65%);
          cursor: grab;
        }
        @media (prefers-reduced-motion: reduce) {
          .priorities-range::-webkit-slider-thumb { transition: none; }
        }
      `}</style>

      <motion.div
        dir="rtl"
        className="space-y-6 pb-8"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.header
          variants={itemVariants}
          className="relative overflow-hidden rounded-[26px] bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#7B5B4A] p-6 text-white shadow-xl shadow-[#5C4033]/10 sm:p-8"
        >
          <div className="pointer-events-none absolute -left-12 -top-20 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-50">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                تخطيط ذكي قائم على الأثر
              </span>
              <h1 className="dashboard-heading text-3xl font-extrabold tracking-tight sm:text-4xl">ترتيب الأولويات</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                وازن معايير التعافي وشاهد كيف يتغير ترتيب المناطق لحظياً.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-[10px] font-semibold text-white/60">مناطق ضمن التحليل</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{initialZones.length}</p>
            </div>
          </div>
        </motion.header>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(300px,0.82fr)_minmax(0,1.18fr)]">
          <motion.div variants={itemVariants} className="space-y-4">
            <Card className="!rounded-[22px] !border-[#F5EFE7] shadow-sm">
              <div className="mb-6 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#7B5B4A]">معايير التقييم</p>
                  <h2 className="mt-1 text-lg font-extrabold text-[#3E2A20]">أوزان الأولوية</h2>
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FAF6F0] text-[#3E2A20]">
                  <SlidersHorizontal className="h-5 w-5" />
                </span>
              </div>

              <div className="space-y-6">
                {criteria.map((key) => (
                  <div key={key}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <label htmlFor={`priority-weight-${key}`} className="text-xs font-bold text-[#4D5938]">
                        {criteriaLabels[key]}
                      </label>
                      <motion.span
                        key={`${key}-${weights[key]}`}
                        initial={{ opacity: 0.55, y: 3 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="min-w-12 rounded-lg bg-[#FAF6F0] px-2 py-1 text-center text-xs font-extrabold tabular-nums text-[#3E2A20]"
                      >
                        {weights[key]}%
                      </motion.span>
                    </div>
                    <input
                      id={`priority-weight-${key}`}
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={weights[key]}
                      aria-label={`${criteriaLabels[key]}: ${weights[key]} بالمئة`}
                      onChange={(event) => handleWeightChange(key, Number(event.target.value))}
                      className="priorities-range w-full cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-4"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-6 border-t border-[#F5EFE7] pt-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#4D5938]">إجمالي الأوزان</span>
                  <motion.span
                    aria-live="polite"
                    animate={shouldReduceMotion ? undefined : { scale: [1, 1.035, 1] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-extrabold tabular-nums ${
                      weightsAreValid ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${weightsAreValid ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    {totalWeight}%
                    <span className="text-[9px] font-bold">{weightsAreValid ? 'متوازن' : 'غير متوازن'}</span>
                  </motion.span>
                </div>

                <AnimatePresence mode="wait">
                  {!weightsAreValid && (
                    <motion.p
                      key="weight-warning"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-3 overflow-hidden text-[11px] leading-5 text-rose-700"
                    >
                      {shortage > 0 ? `متبقٍ ${shortage}% للوصول إلى 100%.` : `تجاوزت المجموع بمقدار ${Math.abs(shortage)}%.`}
                    </motion.p>
                  )}
                </AnimatePresence>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={handleRunAlgorithm}
                    disabled={!weightsAreValid || isRunning}
                    className="!min-h-11 !flex-1 !rounded-xl !bg-gradient-to-l !from-[#5C4033] !to-[#3E2A20] !text-sm !text-white !shadow-md !shadow-[#5C4033]/15 hover:!-translate-y-0.5 disabled:!translate-y-0"
                  >
                    {isRunning ? (
                      <><RefreshCw className="h-4 w-4 animate-spin" /> جارٍ إعادة الترتيب...</>
                    ) : runComplete ? (
                      <><CheckCircle2 className="h-4 w-4" /> تم تحديث الأولويات</>
                    ) : (
                      <><SlidersHorizontal className="h-4 w-4" /> تطبيق الأوزان</>
                    )}
                  </Button>
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="إعادة الأوزان الافتراضية"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#F5EFE7] bg-white text-[#7B5B4A] transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowSensitivity(true)}
              className="!min-h-12 !w-full !justify-between !rounded-2xl !border !border-[#F5EFE7] !bg-white !px-4 !text-sm !text-[#3E2A20] shadow-sm hover:!border-blue-200 hover:!bg-blue-50/60"
            >
              <span className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                تحليل حساسية الأوزان
              </span>
              <span className="text-[10px] font-semibold text-[#7B5B4A]">عرض مخطط Tornado</span>
            </Button>
          </motion.div>

          <motion.div variants={itemVariants} className="min-w-0 space-y-5">
            <Card className="!rounded-[22px] !border-[#F5EFE7] !bg-gradient-to-br !from-white !to-[#FAF6F0] shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <motion.span
                    animate={shouldReduceMotion ? undefined : { scale: [1, 1.08, 1], rotate: [0, -5, 0] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="grid h-10 w-10 place-items-center rounded-2xl bg-amber-50 text-amber-600"
                  >
                    <Lightbulb className="h-5 w-5" />
                  </motion.span>
                  <div>
                    <p className="text-xs font-bold text-[#7B5B4A]">قراءة ذكية للبيانات</p>
                    <h2 className="text-base font-extrabold text-[#3E2A20]">التوصيات الذكية</h2>
                  </div>
                </div>
                <span className="hidden rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-[#7B5B4A] sm:inline-flex">
                  {recommendations.length} توصيات
                </span>
              </div>

              <motion.div className="grid grid-cols-1 gap-2.5" variants={pageVariants} initial="hidden" animate="visible">
                {recommendations.map((recommendation) => {
                  const RecommendationIcon = recommendation.icon;
                  return (
                    <motion.div
                      key={recommendation.id}
                      variants={itemVariants}
                      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                      className={`flex items-start gap-3 rounded-2xl border p-3.5 ${recommendationStyles[recommendation.type]}`}
                    >
                      <motion.span
                        animate={shouldReduceMotion ? undefined : { scale: [1, 1.1, 1] }}
                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: recommendation.id * 0.12 }}
                        className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/80 shadow-sm"
                      >
                        <RecommendationIcon className="h-4 w-4" />
                      </motion.span>
                      <div>
                        <p className="mb-1 text-[10px] font-extrabold opacity-70">{recommendation.label}</p>
                        <p className="text-xs leading-5">{recommendation.text}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            </Card>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#7B5B4A]">تخصيص الموارد</p>
                <h2 className="mt-1 text-lg font-extrabold text-[#3E2A20]">المناطق حسب الأولوية</h2>
              </div>
              <button
                type="button"
                aria-pressed={showScenarios}
                onClick={() => setShowScenarios((shown) => !shown)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition ${
                  showScenarios ? 'border-[#3E2A20] bg-[#3E2A20] text-white shadow-md' : 'border-[#F5EFE7] bg-white text-[#4D5938] hover:border-amber-300 hover:bg-amber-50/50'
                }`}
              >
                <BarChart3 className="h-4 w-4" />
                {showScenarios ? 'إخفاء مقارنة السيناريوهات' : 'مقارنة السيناريوهات'}
              </button>
            </div>

            <AnimatePresence initial={false}>
              {showScenarios && (
                <motion.section
                  key="scenario-comparison"
                  aria-label="مقارنة سيناريوهات الأوزان"
                  initial={{ opacity: 0, height: 0, y: 8 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: 8 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.28 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {scenarioComparisons.map((scenario) => (
                      <ScenarioCard
                        key={scenario.title}
                        {...scenario}
                        reducedMotion={Boolean(shouldReduceMotion)}
                      />
                    ))}
                  </div>
                </motion.section>
              )}
            </AnimatePresence>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#F5EFE7] bg-white/80 px-3.5 py-2.5 text-[10px]">
              <span className="flex items-center gap-2 font-semibold text-[#7B5B4A]">
                <span className={`h-2 w-2 rounded-full ${weightsAreValid ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                {weightsAreValid ? 'الترتيب محدث حسب الأوزان الحالية' : 'اضبط المجموع على 100% لتطبيق الترتيب'}
              </span>
              <span className="text-[#7B5B4A]">الترتيب يتغير مباشرةً مع الأوزان</span>
            </div>

            <AnimatePresence initial={false} mode="popLayout">
              {rankedZones.map((zone, index) => (
                <motion.div
                  key={zone.id}
                  layout
                  initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ layout: { duration: shouldReduceMotion ? 0 : 0.4, type: 'spring', stiffness: 320, damping: 30 } }}
                  whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                >
                  <Card className="relative overflow-hidden !rounded-[20px] !border-[#F5EFE7] !p-4 shadow-sm transition-shadow hover:!shadow-lg hover:!shadow-[#3E2A20]/[0.07] sm:!p-5">
                    {index === 0 && <span className="absolute inset-y-0 right-0 w-1 bg-gradient-to-b from-amber-300 to-amber-600" />}
                    <div className="flex items-start gap-3 sm:gap-4">
                      <motion.div
                        layout
                        className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-sm font-black text-white shadow-sm sm:h-12 sm:w-12 sm:text-base ${
                          index === 0 ? 'bg-gradient-to-br from-amber-400 to-amber-600' : index === 1 ? 'bg-[#7B5B4A]' : 'bg-[#EDE3D7] text-[#4D5938]'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </motion.div>

                      <div className="min-w-0 flex-1">
                        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-extrabold text-[#4D5938]">{zone.name}</h3>
                            <p className="mt-1 text-[10px] text-[#7B5B4A]">درجة الأولوية الموزونة</p>
                          </div>
                          <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-2.5 py-1.5 text-amber-800">
                            <Award className="h-4 w-4" />
                            <span className="text-sm font-extrabold tabular-nums">{(zone.score * 100).toFixed(1)}%</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {criteria.map((key) => (
                            <div key={key} className="flex items-center gap-2.5">
                              <span className="w-24 shrink-0 text-[9px] font-semibold text-[#7B5B4A]">{criteriaLabels[key]}</span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F5EFE7]">
                                <motion.div
                                  className="h-full rounded-full"
                                  style={{ backgroundColor: criteriaColors[key] }}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${zone.contributions[key] * 100}%` }}
                                  transition={{ duration: shouldReduceMotion ? 0 : 0.45, ease: 'easeOut' }}
                                />
                              </div>
                              <span className="w-9 text-left text-[9px] font-bold tabular-nums text-[#7B5B4A]">
                                {(zone.contributions[key] * 100).toFixed(0)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>

        <AnimatePresence>
          {showSensitivity && (
            <SensitivityModal
              items={sensitivityItems}
              zoneName={rankedZones[0]?.name ?? 'المنطقة الأولى'}
              reducedMotion={Boolean(shouldReduceMotion)}
              onClose={() => setShowSensitivity(false)}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </MainLayout>
  );
}
