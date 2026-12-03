import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpLeft,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Minus,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import type { UserRole } from '../../types/user.types';

interface MaterialPrice {
  id: number;
  material: string;
  unit: string;
  price: number;
  previousPrice: number;
  source: string;
  effectiveDate: string;
}

interface MaterialPricesPageProps {
  userRole: UserRole;
}

type MaterialDraft = Omit<MaterialPrice, 'id' | 'previousPrice'>;
type Trend = 'up' | 'down' | 'stable';

const initialPrices: MaterialPrice[] = [
  { id: 1, material: 'أسمنت', unit: 'طن', price: 85, previousPrice: 80, source: 'نشرة أسعار محلية', effectiveDate: '2026-02-01' },
  { id: 2, material: 'حديد تسليح', unit: 'طن', price: 620, previousPrice: 600, source: 'نشرة أسعار محلية', effectiveDate: '2026-02-01' },
  { id: 3, material: 'رمل', unit: 'م³', price: 12, previousPrice: 12, source: 'مورد محلي', effectiveDate: '2026-01-15' },
  { id: 4, material: 'حصى', unit: 'م³', price: 15, previousPrice: 16, source: 'مورد محلي', effectiveDate: '2026-01-15' },
  { id: 5, material: 'طوب', unit: 'وحدة', price: 0.35, previousPrice: 0.35, source: 'مورد محلي', effectiveDate: '2026-01-10' },
  { id: 6, material: 'عمالة', unit: 'ساعة', price: 3.5, previousPrice: 3.2, source: 'وزارة العمل', effectiveDate: '2026-01-01' },
];

const getTrend = (price: number, previousPrice: number): Trend => {
  if (price > previousPrice) return 'up';
  if (price < previousPrice) return 'down';
  return 'stable';
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat('ar-SY', { maximumFractionDigits: 2 }).format(price);

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

export default function MaterialPricesPage({ userRole }: MaterialPricesPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [prices, setPrices] = useState(initialPrices);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPrice, setEditingPrice] = useState<MaterialPrice | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const filteredPrices = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('ar');
    if (!query) return prices;
    return prices.filter(({ material, source, unit }) =>
      `${material} ${source} ${unit}`.toLocaleLowerCase('ar').includes(query),
    );
  }, [prices, searchQuery]);

  const trendCounts = useMemo(
    () => prices.reduce(
      (counts, item) => {
        counts[getTrend(item.price, item.previousPrice)] += 1;
        return counts;
      },
      { up: 0, down: 0, stable: 0 },
    ),
    [prices],
  );

  const openAddDrawer = () => {
    setEditingPrice(null);
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (price: MaterialPrice) => {
    setEditingPrice(price);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => setIsDrawerOpen(false);

  const savePrice = (draft: MaterialDraft) => {
    if (editingPrice) {
      setPrices((current) => current.map((item) => item.id === editingPrice.id
        ? {
          ...item,
          ...draft,
          previousPrice: item.price === draft.price ? item.previousPrice : item.price,
        }
        : item));
    } else {
      setPrices((current) => [
        ...current,
        {
          ...draft,
          id: Math.max(0, ...current.map((item) => item.id)) + 1,
          previousPrice: draft.price,
        },
      ]);
    }
    closeDrawer();
  };

  return (
    <MainLayout userRole={userRole}>
      <motion.main
        dir="rtl"
        className="space-y-6 pb-8"
        initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.35 }}
      >
        <header className="relative overflow-hidden rounded-[26px] bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#7B5B4A] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
          <div className="pointer-events-none absolute -left-12 -top-20 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-amber-100">
                <CircleDollarSign className="h-4 w-4" />
                مرجع تكاليف إعادة الإعمار
              </span>
              <h1 className="dashboard-heading text-3xl font-extrabold tracking-tight sm:text-4xl">إدارة أسعار المواد</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                راجع أسعار السوق واتجاهاتها، وحدّث بيانات المواد المستخدمة في تقدير التكاليف.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddDrawer}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-950/15 transition hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Plus className="h-5 w-5" />
              إضافة مادة جديدة
            </button>
          </div>
        </header>

        <section aria-label="ملخص اتجاهات الأسعار" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="إجمالي المواد" value={prices.length} icon={<PackagePlus className="h-5 w-5" />} tone="navy" />
          <SummaryCard label="أسعار مرتفعة" value={trendCounts.up} icon={<ArrowUpLeft className="h-5 w-5" />} tone="rose" />
          <SummaryCard label="أسعار منخفضة" value={trendCounts.down} icon={<ArrowDownLeft className="h-5 w-5" />} tone="green" />
          <SummaryCard label="أسعار مستقرة" value={trendCounts.stable} icon={<Minus className="h-5 w-5" />} tone="amber" />
        </section>

        <Card className="!overflow-hidden !rounded-[24px] !border-[#F5EFE7] !p-0 shadow-sm">
          <div className="flex flex-col gap-4 border-b border-[#F5EFE7] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-lg font-extrabold text-[#3E2A20]">قائمة أسعار المواد</h2>
              <p className="mt-1 text-xs text-[#7B5B4A]">تظهر الأسعار بعملة الدولار الأمريكي</p>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="ابحث عن مادة أو مصدر..."
                aria-label="ابحث عن مادة أو مصدر"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pe-10 ps-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-100"
              />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-sm">
              <thead className="bg-[#FAF6F0]">
                <tr className="border-b border-slate-200 text-right">
                  <th scope="col" className="px-5 py-3.5 font-semibold text-slate-500">المادة</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold text-slate-500">الوحدة</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold text-slate-500">السعر الحالي</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold text-slate-500">السعر السابق</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold text-slate-500">اتجاه السعر</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold text-slate-500">المصدر</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold text-slate-500">تاريخ السريان</th>
                  <th scope="col" className="px-5 py-3.5 text-center font-semibold text-slate-500">الإجراء</th>
                </tr>
              </thead>
              <motion.tbody
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.045 } },
                }}
              >
                {filteredPrices.map((price) => (
                  <PriceRow
                    key={price.id}
                    price={price}
                    shouldReduceMotion={shouldReduceMotion}
                    onEdit={() => openEditDrawer(price)}
                  />
                ))}
              </motion.tbody>
            </table>
          </div>

          {filteredPrices.length === 0 && (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                <Search className="h-5 w-5" />
              </div>
              <p className="font-bold text-slate-600">لا توجد نتائج مطابقة</p>
              <p className="mt-1 text-xs text-slate-400">جرّب البحث باسم مادة أو مصدر مختلف.</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F5EFE7] px-5 py-3.5 text-xs text-slate-400 sm:px-6">
            <span>عرض {filteredPrices.length} من {prices.length} مادة</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5" />
              الأسعار التجريبية قابلة للتعديل محلياً
            </span>
          </div>
        </Card>
      </motion.main>

      <AnimatePresence>
        {isDrawerOpen && (
          <PriceEditorDrawer
            key={editingPrice?.id ?? 'new'}
            price={editingPrice}
            onClose={closeDrawer}
            onSave={savePrice}
            reduceMotion={shouldReduceMotion}
          />
        )}
      </AnimatePresence>
    </MainLayout>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: 'navy' | 'rose' | 'green' | 'amber';
}) {
  const tones = {
    navy: 'bg-[#FAF6F0] text-[#3E2A20]',
    rose: 'bg-rose-50 text-rose-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <Card className="!rounded-[20px] !border-[#F5EFE7] !p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#3E2A20]">{value}</p>
        </div>
        <div className={`grid h-11 w-11 place-items-center rounded-2xl ${tones[tone]}`}>{icon}</div>
      </div>
    </Card>
  );
}

function PriceRow({
  price,
  shouldReduceMotion,
  onEdit,
}: {
  price: MaterialPrice;
  shouldReduceMotion: boolean;
  onEdit: () => void;
}) {
  const trend = getTrend(price.price, price.previousPrice);
  const change = price.previousPrice === 0 ? 0 : ((price.price - price.previousPrice) / price.previousPrice) * 100;
  const trendStyles = {
    up: 'bg-rose-50 text-rose-700 ring-rose-100',
    down: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    stable: 'bg-slate-100 text-slate-500 ring-slate-200',
  };
  const TrendIcon = trend === 'up' ? ArrowUpLeft : trend === 'down' ? ArrowDownLeft : Minus;

  return (
    <motion.tr
      layout
      initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      whileHover={shouldReduceMotion ? undefined : { y: -1 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
      className="group border-b border-slate-100 bg-white transition-colors hover:bg-[#FAF6F0] last:border-0"
    >
      <td className="px-5 py-4 font-bold text-[#4D5938]">{price.material}</td>
      <td className="px-4 py-4 text-slate-500">{price.unit}</td>
      <td className="px-4 py-4 font-extrabold tabular-nums text-[#3E2A20]">{formatPrice(price.price)} <span className="text-[10px] font-medium text-slate-400">$</span></td>
      <td className="px-4 py-4 tabular-nums text-slate-500">{formatPrice(price.previousPrice)} <span className="text-[10px] text-slate-400">$</span></td>
      <td className="px-4 py-4">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${trendStyles[trend]}`}>
          <motion.span
            key={trend}
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            className="inline-flex"
          >
            <TrendIcon className="h-3.5 w-3.5" />
          </motion.span>
          {trend === 'stable' ? 'مستقر' : `${change > 0 ? '+' : ''}${change.toFixed(1)}٪`}
        </span>
      </td>
      <td className="px-4 py-4 text-xs text-slate-500">{price.source}</td>
      <td className="px-4 py-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
          {price.effectiveDate}
        </span>
      </td>
      <td className="px-5 py-4 text-center">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`تعديل سعر ${price.material}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-amber-50 hover:text-amber-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </td>
    </motion.tr>
  );
}

function PriceEditorDrawer({
  price,
  onClose,
  onSave,
  reduceMotion,
}: {
  price: MaterialPrice | null;
  onClose: () => void;
  onSave: (draft: MaterialDraft) => void;
  reduceMotion: boolean;
}) {
  const [material, setMaterial] = useState(price?.material ?? '');
  const [unit, setUnit] = useState(price?.unit ?? 'طن');
  const [priceValue, setPriceValue] = useState(price ? String(price.price) : '');
  const [source, setSource] = useState(price?.source ?? '');
  const [effectiveDate, setEffectiveDate] = useState(price?.effectiveDate ?? today());
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericPrice = Number(priceValue);
    if (!material.trim() || !source.trim() || !effectiveDate || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('يرجى إدخال بيانات صحيحة في جميع الحقول.');
      return;
    }
    onSave({
      material: material.trim(),
      unit,
      price: numericPrice,
      source: source.trim(),
      effectiveDate,
    });
  };

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex justify-start bg-slate-950/45 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="price-drawer-title"
        dir="rtl"
        initial={{ x: reduceMotion ? 0 : '-100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduceMotion ? 0 : '-100%' }}
        transition={{ type: reduceMotion ? 'tween' : 'spring', damping: 28, stiffness: 260 }}
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
              <CircleDollarSign className="h-3.5 w-3.5" />
              تحديث قاعدة الأسعار
            </span>
            <h2 id="price-drawer-title" className="text-xl font-extrabold text-[#3E2A20]">
              {price ? `تعديل سعر ${price.material}` : 'إضافة مادة جديدة'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">أدخل بيانات السعر ومصدرها لتحديث القائمة.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
            <FormField label="اسم المادة">
              <input required value={material} onChange={(event) => setMaterial(event.target.value)} placeholder="مثال: أسمنت" className={inputClass} />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="الوحدة">
                <div className="relative">
                  <select value={unit} onChange={(event) => setUnit(event.target.value)} className={`${inputClass} appearance-none`}>
                    <option value="طن">طن</option>
                    <option value="م³">م³</option>
                    <option value="وحدة">وحدة</option>
                    <option value="ساعة">ساعة</option>
                    <option value="كغ">كغ</option>
                    <option value="م²">م²</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </FormField>
              <FormField label="السعر بالدولار">
                <input required min="0" step="any" type="number" value={priceValue} onChange={(event) => setPriceValue(event.target.value)} placeholder="85" className={inputClass} />
              </FormField>
            </div>
            <FormField label="مصدر السعر">
              <input required value={source} onChange={(event) => setSource(event.target.value)} placeholder="نشرة أسعار محلية" className={inputClass} />
            </FormField>
            <FormField label="تاريخ السريان">
              <input required type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} className={inputClass} />
            </FormField>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700">{error}</p>}
            <p className="rounded-xl bg-[#FAF6F0] px-3.5 py-3 text-xs leading-5 text-slate-500">
              عند تعديل السعر، سيُحفظ السعر الحالي كسعر سابق لحساب نسبة التغير تلقائياً.
            </p>
          </div>
          <div className="flex gap-3 border-t border-slate-100 p-5">
            <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-600 transition hover:bg-slate-50">
              إلغاء
            </button>
            <button type="submit" className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 px-4 text-sm font-extrabold text-slate-950 shadow-md shadow-amber-700/10 transition hover:-translate-y-0.5 hover:shadow-lg">
              <Check className="h-4 w-4" />
              {price ? 'حفظ التعديلات' : 'إضافة المادة'}
            </button>
          </div>
        </form>
      </motion.aside>
    </motion.div>
  );
}

const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-100';

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-slate-600">{label}</span>
      {children}
    </label>
  );
}
