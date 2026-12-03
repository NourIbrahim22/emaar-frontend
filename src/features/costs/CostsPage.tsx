import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { useCountUp } from 'react-countup';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpLeft,
  CheckCircle2,
  CircleDollarSign,
  FileDown,
  Package,
  Pencil,
  Save,
  Settings2,
  TrendingUp,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

const CostsCharts = lazy(() => import('./CostsCharts'));

interface CostsPageProps {
  userRole: UserRole;
}

type CostCategory = 'materials' | 'labor' | 'equipment';

interface BOQItem {
  id: number;
  material: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  category: CostCategory;
  editable: boolean;
}

const initialBOQ: BOQItem[] = [
  { id: 1, material: 'أسمنت', quantity: 1250, unit: 'طن', unitPrice: 85, category: 'materials', editable: true },
  { id: 2, material: 'حديد تسليح', quantity: 320, unit: 'طن', unitPrice: 620, category: 'materials', editable: true },
  { id: 3, material: 'رمل', quantity: 4500, unit: 'م³', unitPrice: 12, category: 'materials', editable: true },
  { id: 4, material: 'حصى', quantity: 3200, unit: 'م³', unitPrice: 15, category: 'materials', editable: true },
  { id: 5, material: 'طوب', quantity: 85000, unit: 'وحدة', unitPrice: 0.35, category: 'materials', editable: true },
  { id: 6, material: 'أعمال العمالة', quantity: 12000, unit: 'ساعة', unitPrice: 3.5, category: 'labor', editable: true },
  { id: 7, material: 'معدات وآليات', quantity: 800, unit: 'ساعة', unitPrice: 25, category: 'equipment', editable: true },
];

const categoryDetails: Record<CostCategory, { label: string; color: string }> = {
  materials: { label: 'المواد', color: '#3E2A20' },
  labor: { label: 'العمالة', color: '#AE793D' },
  equipment: { label: 'المعدات', color: '#5A7888' },
};

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const formatCurrency = (value: number) => `${numberFormat.format(value)} $`;

function VerificationRing({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  return (
    <div className="relative grid h-24 w-24 shrink-0 place-items-center" role="img" aria-label={`تم التحقق من ${value} بالمئة`}>
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r="41" fill="none" stroke="#F5EFE7" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r="41"
          fill="none"
          stroke="#B5654A"
          strokeWidth="8"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100 100"
          initial={{ strokeDashoffset: 100 }}
          animate={{ strokeDashoffset: 100 - value }}
          transition={{ duration: reducedMotion ? 0 : 1.15, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-xl font-extrabold tabular-nums text-[#3E2A20]">{value}%</p>
        <p className="text-[9px] font-semibold text-[#7B5B4A]">متحقق</p>
      </div>
    </div>
  );
}

function AnimatedROI({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null!);
  useCountUp({ ref, end: value, duration: 1.5, decimals: 1, separator: ',' });

  return <span ref={ref}>0</span>;
}

export default function CostsPage({ userRole }: CostsPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const [boqItems, setBoqItems] = useState(initialBOQ);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState('');
  const [hasCalculated, setHasCalculated] = useState(false);

  const totalCost = useMemo(
    () => boqItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
    [boqItems],
  );
  const confidenceRate = 0.87;
  const uncertaintyRange = {
    low: totalCost * (1 - (1 - confidenceRate) * 0.5),
    expected: totalCost,
    high: totalCost * (1 + (1 - confidenceRate) * 0.5),
  };
  const verificationRate = 62;
  const verifiedCost = totalCost * (verificationRate / 100);
  const beneficiaries = 45000;
  const impactFactor = 1.5;
  const roi = (beneficiaries * impactFactor) / (totalCost / 1000);
  const roiGrade = roi > 100 ? 'A' : roi > 50 ? 'B' : 'C';

  const costBreakdown = useMemo(() => {
    const categoryTotals: Record<CostCategory, number> = { materials: 0, labor: 0, equipment: 0 };
    boqItems.forEach((item) => {
      categoryTotals[item.category] += item.quantity * item.unitPrice;
    });
    return (Object.keys(categoryDetails) as CostCategory[]).map((category) => ({
      name: categoryDetails[category].label,
      value: categoryTotals[category],
      color: categoryDetails[category].color,
    }));
  }, [boqItems]);

  const scenarioData = [
    { name: 'متفائل', cost: uncertaintyRange.low, color: '#4D5938' },
    { name: 'متحفظ', cost: uncertaintyRange.expected, color: '#8D6032' },
    { name: 'متشائم', cost: uncertaintyRange.high, color: '#A14D40' },
  ];

  const handleEdit = (id: number, currentPrice: number) => {
    setEditingId(id);
    setEditValue(String(currentPrice));
    setEditError('');
  };

  const handleSave = (id: number) => {
    const newPrice = Number(editValue);
    if (editValue.trim() === '' || !Number.isFinite(newPrice) || newPrice < 0) {
      setEditError('أدخل سعراً صالحاً يساوي صفراً أو أكثر.');
      return;
    }

    setBoqItems((items) => items.map((item) => (
      item.id === id ? { ...item, unitPrice: newPrice } : item
    )));
    setEditingId(null);
    setEditValue('');
    setEditError('');
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValue('');
    setEditError('');
  };

  const gradeTone = {
    A: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    B: 'border-amber-200 bg-amber-50 text-amber-700',
    C: 'border-rose-200 bg-rose-50 text-rose-700',
  }[roiGrade];

  return (
    <MainLayout userRole={userRole}>
      <motion.div
        dir="rtl"
        className="space-y-6 pb-8"
        initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.42 }}
      >
        <header className="relative overflow-hidden rounded-[26px] bg-gradient-to-l from-[#5C4033] via-[#3E2A20] to-[#4D5938] p-6 text-white shadow-xl shadow-[#3E2A20]/10 sm:p-8">
          <div className="pointer-events-none absolute -left-12 -top-20 h-56 w-56 rounded-full bg-[#AE793D]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
                <CircleDollarSign className="h-3.5 w-3.5 text-amber-300" />
                تخطيط مالي قائم على البيانات
              </span>
              <h1 className="dashboard-heading text-3xl font-extrabold tracking-tight sm:text-4xl">تكاليف إعادة الإعمار</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                راجع كميات المشروع وأسعاره، وقارن السيناريوهات قبل اعتماد الميزانية.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-[10px] font-semibold text-white/60">إجمالي بنود جدول الكميات</p>
              <p className="mt-1 text-xl font-extrabold tabular-nums">{formatCurrency(totalCost)}</p>
            </div>
          </div>
        </header>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#7B5B4A]">آخر تحديث للأسعار: 15 كانون الثاني 2026</p>
          <Button
            type="button"
            onClick={() => setHasCalculated(true)}
            disabled={hasCalculated}
            className="!min-h-11 !rounded-xl !bg-gradient-to-l !from-[#9D533E] !to-[#7D4032] !px-5 !text-sm !text-white !shadow-md !shadow-amber-600/15 hover:!-translate-y-0.5 disabled:!translate-y-0"
          >
            <Settings2 className="h-4 w-4" />
            {hasCalculated ? 'تم تحديث التقدير' : 'حساب التكلفة التقديرية'}
          </Button>
        </div>

        {!hasCalculated ? (
          <Card className="flex min-h-[280px] flex-col items-center justify-center !rounded-[24px] !border-[#F5EFE7] bg-gradient-to-br from-white to-[#FAF6F0] px-6 text-center">
            <div className="mb-4 grid h-16 w-16 place-items-center rounded-[22px] bg-[#F5EFE7] text-[#4D5938]">
              <CircleDollarSign className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-extrabold text-[#4D5938]">جاهزون لتقدير ميزانيتك</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#7B5B4A]">
              احسب التكلفة من جدول الكميات لعرض تفاصيل التحقق، ومكونات التكلفة، والسيناريوهات المحتملة.
            </p>
          </Card>
        ) : (
          <motion.div
            className="space-y-6"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.08 } },
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
              <motion.div
                variants={cardVariants}
                className="relative overflow-hidden rounded-[22px] border border-[#F5EFE7] bg-white p-5 shadow-sm"
              >
                <div className="absolute -left-8 -top-8 h-28 w-28 rounded-full bg-amber-100/70 blur-2xl" />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#7B5B4A]">التكلفة المتوقعة</p>
                    <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#3E2A20]">{formatCurrency(totalCost)}</p>
                    <p className="mt-1 text-[10px] text-[#7B5B4A]">إجمالي البنود المدرجة</p>
                  </div>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-700">
                    <CircleDollarSign className="h-5 w-5" />
                  </span>
                </div>
              </motion.div>

              <motion.div
                variants={cardVariants}
                className="rounded-[22px] border border-[#F5EFE7] bg-white p-5 shadow-sm"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#7B5B4A]">نطاق التقدير</p>
                    <p className="mt-1 text-[10px] text-[#E5D9CC]">بحسب ثقة التقييم الحالي</p>
                  </div>
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                </div>
                <div className="space-y-2 text-xs">
                  <p className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-bold text-emerald-700"><ArrowDownLeft className="h-3.5 w-3.5" /> متفائل</span>
                    <span className="font-bold tabular-nums text-[#4D5938]">{formatCurrency(uncertaintyRange.low)}</span>
                  </p>
                  <p className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-bold text-amber-700"><CircleDollarSign className="h-3.5 w-3.5" /> متوقع</span>
                    <span className="font-bold tabular-nums text-[#4D5938]">{formatCurrency(uncertaintyRange.expected)}</span>
                  </p>
                  <p className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-bold text-rose-700"><ArrowUpLeft className="h-3.5 w-3.5" /> متشائم</span>
                    <span className="font-bold tabular-nums text-[#4D5938]">{formatCurrency(uncertaintyRange.high)}</span>
                  </p>
                </div>
              </motion.div>

              <motion.div
                variants={cardVariants}
                className="flex items-center justify-between gap-3 rounded-[22px] border border-[#F5EFE7] bg-white p-5 shadow-sm"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#7B5B4A]">التحقق الميداني</p>
                  <p className="mt-2 text-lg font-extrabold text-[#3E2A20]">مؤشرات موثقة</p>
                  <p className="mt-1 text-[10px] text-[#7B5B4A]">{formatCurrency(verifiedCost)} من التكلفة</p>
                  <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> {verificationRate}% من التقييمات
                  </span>
                </div>
                <VerificationRing value={verificationRate} reducedMotion={Boolean(shouldReduceMotion)} />
              </motion.div>

              <motion.div
                variants={cardVariants}
                className="relative overflow-hidden rounded-[22px] border border-[#F5EFE7] bg-gradient-to-br from-[#FAF6F0] via-white to-[#F5EFE7] p-5 shadow-sm"
              >
                <div className="absolute -left-8 -top-8 h-28 w-28 rounded-full bg-emerald-200/50 blur-2xl" />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-[#7B5B4A]">العائد على الإعمار</p>
                      <TrendingUp className="h-4 w-4 text-[#9D533E]" />
                    </div>
                    <p className="mt-3 text-4xl font-black tracking-tight text-[#5C4033]" dir="ltr">
                      <AnimatedROI value={roi} />
                    </p>
                    <p className="mt-1 text-[10px] text-[#7B5B4A]">قيمة أثر تقديرية لكل ألف دولار</p>
                  </div>
                  <span className={`grid h-12 w-12 place-items-center rounded-2xl border text-xl font-black shadow-sm ${gradeTone}`}>
                    {roiGrade}
                  </span>
                </div>
                <div className="relative mt-4 flex items-center justify-between border-t border-[#F5EFE7] pt-3 text-[10px]">
                  <span className="text-[#7B5B4A]">المستفيدون المتوقعون</span>
                  <span className="font-extrabold text-[#4D5938]">{beneficiaries.toLocaleString('en-US')} شخص</span>
                </div>
              </motion.div>
            </div>

            <Suspense
              fallback={
                <div className="grid min-h-[280px] place-items-center rounded-[22px] border border-[#F5EFE7] bg-white text-sm text-[#7B5B4A]" role="status">
                  جارٍ تحميل المخططات...
                </div>
              }
            >
              <CostsCharts
                costBreakdown={costBreakdown}
                scenarioData={scenarioData}
                totalCost={totalCost}
                confidenceRate={confidenceRate}
                reducedMotion={Boolean(shouldReduceMotion)}
              />
            </Suspense>

            <motion.div variants={cardVariants}>
              <Card className="!overflow-hidden !rounded-[22px] !border-[#F5EFE7] !p-0 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F5EFE7] px-5 py-5 sm:px-6">
                  <div>
                    <p className="text-xs font-bold text-[#7B5B4A]">جدول الكميات</p>
                    <h2 className="mt-1 text-lg font-extrabold text-[#3E2A20]">قائمة المواد والتكاليف (BOQ)</h2>
                    <p className="mt-1 text-[10px] text-[#7B5B4A]">حرّر سعر الوحدة لتحديث الإجمالي والمؤشرات مباشرةً</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="!rounded-xl !border !border-[#F5EFE7] !bg-white !text-[#4D5938] hover:!bg-[#FAF6F0]"
                  >
                    <FileDown className="h-4 w-4" />
                    تصدير
                  </Button>
                </div>

                <div className="overflow-x-auto px-3 pb-2 sm:px-5">
                  <table className="w-full min-w-[790px] border-separate border-spacing-y-1.5 text-sm">
                    <thead>
                      <tr>
                        <th className="px-3 py-3 text-right text-[10px] font-bold text-[#7B5B4A]">المادة / البند</th>
                        <th className="px-3 py-3 text-right text-[10px] font-bold text-[#7B5B4A]">التصنيف</th>
                        <th className="px-3 py-3 text-right text-[10px] font-bold text-[#7B5B4A]">الكمية</th>
                        <th className="px-3 py-3 text-right text-[10px] font-bold text-[#7B5B4A]">الوحدة</th>
                        <th className="px-3 py-3 text-right text-[10px] font-bold text-[#7B5B4A]">سعر الوحدة</th>
                        <th className="px-3 py-3 text-right text-[10px] font-bold text-[#7B5B4A]">الإجمالي</th>
                        <th className="px-3 py-3 text-center text-[10px] font-bold text-[#7B5B4A]">الإجراء</th>
                      </tr>
                    </thead>
                    <tbody>
                      {boqItems.map((item, index) => {
                        const isEditing = editingId === item.id;
                        const category = categoryDetails[item.category];
                        return (
                          <motion.tr
                            key={item.id}
                            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.25, delay: shouldReduceMotion ? 0 : index * 0.035 }}
                            whileHover={shouldReduceMotion ? undefined : {
                              y: -2,
                              boxShadow: '0 10px 24px rgba(44, 59, 68, 0.09)',
                            }}
                            className="bg-white transition-colors hover:bg-[#FFFFFF]"
                          >
                            <td className="rounded-r-xl px-3 py-3 font-bold text-[#4D5938]">{item.material}</td>
                            <td className="px-3 py-3">
                              <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold" style={{ color: category.color, backgroundColor: `${category.color}14` }}>
                                {item.category === 'materials' ? <Package className="h-3 w-3" /> : item.category === 'labor' ? <Users className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
                                {category.label}
                              </span>
                            </td>
                            <td className="px-3 py-3 tabular-nums text-[#4D5938]">{item.quantity.toLocaleString('en-US')}</td>
                            <td className="px-3 py-3 text-[#7B5B4A]">{item.unit}</td>
                            <td className="min-w-[155px] px-3 py-2">
                              <AnimatePresence mode="wait" initial={false}>
                                {isEditing ? (
                                  <motion.div
                                    key="price-editor"
                                    initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 12 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: shouldReduceMotion ? 0 : -8 }}
                                    transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                                  >
                                    <label className="sr-only" htmlFor={`unit-price-${item.id}`}>سعر وحدة {item.material}</label>
                                    <input
                                      id={`unit-price-${item.id}`}
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={editValue}
                                      autoFocus
                                      dir="ltr"
                                      onChange={(event) => {
                                        setEditValue(event.target.value);
                                        setEditError('');
                                      }}
                                      onKeyDown={(event) => {
                                        if (event.key === 'Enter') handleSave(item.id);
                                        if (event.key === 'Escape') handleCancel();
                                      }}
                                      className={`w-28 rounded-lg border bg-white px-2.5 py-2 text-sm font-bold text-[#4D5938] outline-none transition focus:ring-2 ${
                                        editError ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-amber-300 focus:border-[#B5654A] focus:ring-amber-100'
                                      }`}
                                    />
                                    {editError && <p role="alert" className="mt-1 max-w-36 text-[9px] leading-4 text-red-600">{editError}</p>}
                                  </motion.div>
                                ) : (
                                  <motion.span
                                    key="price-value"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="inline-block font-semibold tabular-nums text-[#4D5938]"
                                  >
                                    {numberFormat.format(item.unitPrice)} $
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </td>
                            <td className="px-3 py-3 font-extrabold tabular-nums text-[#4D5938]">
                              {formatCurrency(item.quantity * item.unitPrice)}
                            </td>
                            <td className="rounded-l-xl px-3 py-2 text-center">
                              <AnimatePresence mode="wait" initial={false}>
                                {isEditing ? (
                                  <motion.div
                                    key="edit-actions"
                                    initial={{ opacity: 0, scale: 0.92 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.92 }}
                                    className="flex items-center justify-center gap-1.5"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleSave(item.id)}
                                      aria-label={`حفظ سعر ${item.material}`}
                                      className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                                    >
                                      <Save className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleCancel}
                                      aria-label={`إلغاء تعديل ${item.material}`}
                                      className="grid h-8 w-8 place-items-center rounded-lg bg-rose-50 text-rose-600 transition hover:bg-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-500"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </motion.div>
                                ) : (
                                  <motion.button
                                    key="edit-button"
                                    type="button"
                                    onClick={() => handleEdit(item.id, item.unitPrice)}
                                    aria-label={`تعديل سعر ${item.material}`}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="mx-auto grid h-8 w-8 place-items-center rounded-lg text-[#7B5B4A] transition hover:bg-amber-50 hover:text-amber-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </motion.button>
                                )}
                              </AnimatePresence>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={5} className="px-3 pt-4 text-left text-xs font-bold text-[#4D5938]">الإجمالي الكلي</td>
                        <td className="px-3 pt-4 text-sm font-black tabular-nums text-[#4F341F]">{formatCurrency(totalCost)}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Card>
            </motion.div>

            {verificationRate < 80 && (
              <motion.div
                variants={cardVariants}
                className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-gradient-to-l from-amber-50 to-white p-4"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-amber-900">ما زالت بعض التكاليف بحاجة إلى تحقق</p>
                  <p className="mt-1 text-xs leading-5 text-amber-800">
                    {100 - verificationRate}% من التقييمات المستخدمة لم تُتحقق ميدانياً بعد؛ لذلك قد تختلف التكلفة الفعلية عن التقدير.
                  </p>
                </div>
              </motion.div>
            )}

            <motion.div variants={cardVariants} className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                variant="ghost"
                className="!min-h-12 !flex-1 !rounded-xl !border !border-[#F5EFE7] !bg-white !text-[#4D5938] hover:!bg-[#FAF6F0]"
              >
                <FileDown className="h-4 w-4" />
                تصدير التقرير الكامل
              </Button>
              <Button
                type="button"
                className="!min-h-12 !flex-1 !rounded-xl !bg-[#5C4033] !text-white hover:!bg-[#3E2A20]"
              >
                <CheckCircle2 className="h-4 w-4" />
                اعتماد التكلفة النهائية
              </Button>
            </motion.div>
          </motion.div>
        )}
      </motion.div>
    </MainLayout>
  );
}

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.36 } },
};
