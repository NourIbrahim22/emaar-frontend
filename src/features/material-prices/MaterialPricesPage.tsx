import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createMaterialPrice, getLatestMaterialPrices, getMaterialPriceHistory,
  type MaterialPriceSnapshot, type MaterialPriceInput,
} from '../../lib/api';
import { createPortal } from 'react-dom';
import {
  Calculator,
  Plus,
  Search,
  Edit,
  TrendingUp,
  TrendingDown,
  X,
  Save,
  History,
  DollarSign,
  Package,
  Lock,
  Eye,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Download,
  SortAsc,
  Command,
  Loader2,
  Check,
  AlertTriangle,
  LineChart,
  Info,
  Undo2,
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface MaterialPricesPageProps {
  userRole: UserRole;
}

/* ============================================================
   Types
   ============================================================ */
interface Material {
  id: string;
  coefficient: string;
  recordedAt: string;
  material: string;
  unit: string;
  price: number;
  previousPrice: number;
  source: string;
  effectiveDate: string;
  stock: number;
  trend: 'up' | 'down' | 'stable';
  history: number[];
}

type TrendFilter = 'all' | 'up' | 'down' | 'stable';
type SortKey = 'name' | 'price-asc' | 'price-desc' | 'stock' | 'change' | 'recent';
type ViewMode = 'cards' | 'table' | 'chart';

/* ============================================================
   Units
   ============================================================ */
const UNITS = ['طن', 'م³', 'وحدة', 'ساعة', 'م²', 'كجم', 'لتر'];

const TREND_STYLES: Record<
  Material['trend'],
  { label: string; icon: typeof TrendingUp; bg: string; text: string; color: string }
> = {
  up: { label: 'مرتفع', icon: TrendingUp, bg: 'bg-red-50', text: 'text-red-600', color: '#DC2626' },
  down: { label: 'منخفض', icon: TrendingDown, bg: 'bg-[#6B7A4A]/10', text: 'text-[#6B7A4A]', color: '#6B7A4A' },
  stable: { label: 'مستقر', icon: Minus, bg: 'bg-[#FAF3E8]', text: 'text-[#96754F]', color: '#96754F' },
};

/* ============================================================
   Helpers
   ============================================================ */
const formatPrice = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);

const formatMoney = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('ar-SY', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(d)
  );

const calcTrend = (price: number, prev: number): Material['trend'] => {
  const diff = price - prev;
  if (Math.abs(diff) < 0.001) return 'stable';
  return diff > 0 ? 'up' : 'down';
};

const changePercent = (price: number, prev: number) => {
  if (prev === 0) return 0;
  return ((price - prev) / prev) * 100;
};

async function loadMaterials(): Promise<Material[]> {
  const latest = await getLatestMaterialPrices();
  if (!latest.length) return [];
  const snapshots = await getMaterialPriceHistory(latest.length === 1 ? latest[0].material_name : undefined, 6);
  const series = new Map<string, MaterialPriceSnapshot[]>();
  for (const snapshot of snapshots) {
    const points = series.get(snapshot.material_name) ?? [];
    points.push(snapshot);
    series.set(snapshot.material_name, points);
  }
  return latest.map(row => {
    const points = series.get(row.material_name) ?? [];
    const index = points.findIndex(p => p.id === row.id);
    const history = index < 0 ? [Number(row.unit_price)] : points.slice(0, index + 1).map(p => Number(p.unit_price));
    const price = Number(row.unit_price);
    const previousPrice = Number(row.previous_price ?? history.at(-2) ?? price);
    return {
      id: row.id, material: row.material_name, unit: row.unit, price, previousPrice,
      coefficient: row.engineering_coefficient, recordedAt: row.snapshot_timestamp,
      source: row.source, stock: Number(row.stock),
      effectiveDate: row.effective_date ?? row.snapshot_timestamp.slice(0, 10),
      trend: calcTrend(price, previousPrice), history,
    };
  });
}

const emptyPrices: Material[] = [];

/* ============================================================
   Sparkline
   ============================================================ */
function Sparkline({
  data,
  color,
  width = 100,
  height = 30,
  showDot = true,
}: {
  data: number[];
  color: string;
  width?: number;
  height?: number;
  showDot?: boolean;
}) {
  const { points, lastX, lastY } = useMemo(() => {
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    const pts = data.map((val, i) => {
      const x = (i / Math.max(1, data.length - 1)) * width;
      const y = height - ((val - min) / range) * height;
      return { x, y };
    });
    const last = pts[pts.length - 1];
    return {
      points: pts.map((p) => `${p.x},${p.y}`).join(' '),
      lastX: last.x,
      lastY: last.y,
    };
  }, [data, width, height]);

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showDot && (
        <circle cx={lastX} cy={lastY} r="3" fill={color} stroke="white" strokeWidth="1.5" />
      )}
    </svg>
  );
}

/* ============================================================
   Material form modal
   ============================================================ */
interface MaterialFormData {
  material: string;
  unit: string;
  price: string;
  previousPrice: string;
  stock: string;
  source: string;
  effectiveDate: string;
}

function MaterialFormModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Material | null;
  onClose: () => void;
  onSave: (data: MaterialFormData) => Promise<void>;
}) {
  const [form, setForm] = useState<MaterialFormData>(() => ({
    material: editing?.material ?? '',
    unit: editing?.unit || 'طن',
    price: editing ? String(editing.price) : '',
    previousPrice: editing ? String(editing.price) : '',
    stock: editing ? String(editing.stock) : '',
    source: editing?.source ?? '',
    effectiveDate: editing?.effectiveDate ?? new Date().toISOString().split('T')[0],
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  /* Esc */
  useEffect(() => {
    if (!open || saving) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, saving]);

  const update = (k: keyof MaterialFormData, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const handleSave = async () => {
    const errs: Record<string, string> = {};
    if (!form.material.trim()) errs.material = 'اسم المادة مطلوب';
    if (!form.price || isNaN(parseFloat(form.price))) errs.price = 'سعر صالح مطلوب';
    else if (parseFloat(form.price) < 0) errs.price = 'يجب أن يكون السعر موجباً';
    if (!form.stock || isNaN(parseFloat(form.stock)) || Number(form.stock) < 0) errs.stock = 'مخزون صالح مطلوب';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
    } catch {
      setErrors({ save: 'تعذّر حفظ السعر. تحقق من القيم والاتصال بالخادم وأعد المحاولة.' });
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => !saving && e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="material-form-title"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E5D5BF] bg-gradient-to-l from-[#FAF3E8] to-white p-5">
              <div className="flex items-center gap-2.5">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white shadow-md">
                  {editing ? <Edit className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </div>
                <div>
                  <h2 id="material-form-title" className="text-base font-extrabold text-[#2D1B0E]">
                    {editing ? `تعديل: ${editing.material}` : 'إضافة مادة جديدة'}
                  </h2>
                  <p className="text-[10px] text-[#96754F]">
                    {editing ? 'حدّث سعر الوحدة والمخزون' : 'أضف مادة جديدة إلى قاعدة الأسعار'}
                  </p>
                </div>
              </div>
              <button
                disabled={saving} onClick={onClose}
                className="grid h-8 w-8 place-items-center rounded-lg text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
              {/* Material */}
              <div>
                <label htmlFor="price-material" className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
                  اسم المادة <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="price-material"
                  aria-invalid={!!errors.material}
                  value={form.material}
                  onChange={(e) => update('material', e.target.value)}
                  placeholder="مثال: أسمنت"
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm transition focus:outline-none focus:ring-2 ${
                    errors.material
                      ? 'border-red-300 focus:ring-red-500/20'
                      : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/20'
                  }`}
                />
                {errors.material && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600">
                    <AlertTriangle className="h-3 w-3" />
                    {errors.material}
                  </p>
                )}
              </div>

              {/* Unit + Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="price-unit" className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">الوحدة</label>
                  <select
                    id="price-unit"
                    value={form.unit}
                    onChange={(e) => update('unit', e.target.value)}
                    className="w-full rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-sm focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="price-price" className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
                    السعر ($) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <DollarSign className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#96754F]" />
                    <input
                      type="number"
                      step="0.01"
                      id="price-price"
                      aria-invalid={!!errors.price}
                      value={form.price}
                      onChange={(e) => update('price', e.target.value)}
                      placeholder="85"
                      className={`w-full rounded-lg border bg-white pr-8 pl-3 py-2.5 text-sm transition focus:outline-none focus:ring-2 ${
                        errors.price
                          ? 'border-red-300 focus:ring-red-500/20'
                          : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/20'
                      }`}
                    />
                  </div>
                  {errors.price && (
                    <p className="mt-1 text-[11px] text-red-600">{errors.price}</p>
                  )}
                </div>
              </div>

              {/* Previous + Stock */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="price-previousPrice" className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
                    السعر السابق ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    id="price-previousPrice"
                    value={form.previousPrice}
                    onChange={(e) => update('previousPrice', e.target.value)}
                    placeholder="80"
                    className="w-full rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-sm focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
                  />
                </div>
                <div>
                  <label htmlFor="price-stock" className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
                    المخزون <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="price-stock"
                    aria-invalid={!!errors.stock}
                    value={form.stock}
                    onChange={(e) => update('stock', e.target.value)}
                    placeholder="1250"
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm transition focus:outline-none focus:ring-2 ${
                      errors.stock
                        ? 'border-red-300 focus:ring-red-500/20'
                        : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/20'
                    }`}
                  />
                  {errors.stock && (
                    <p className="mt-1 text-[11px] text-red-600">{errors.stock}</p>
                  )}
                </div>
              </div>

              {/* Source */}
              <div>
                <label htmlFor="price-source" className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">المصدر</label>
                <input
                  type="text"
                  id="price-source"
                  value={form.source}
                  onChange={(e) => update('source', e.target.value)}
                  placeholder="نشرة أسعار محلية"
                  className="w-full rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-sm focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
                />
              </div>

              {/* Date */}
              <div>
                <label htmlFor="price-effectiveDate" className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
                  تاريخ السريان
                </label>
                <input
                  type="date"
                  id="price-effectiveDate"
                  value={form.effectiveDate}
                  onChange={(e) => update('effectiveDate', e.target.value)}
                  className="w-full rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-sm focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
                />
              </div>

              {/* Info */}
              <div className="flex items-start gap-2 rounded-lg border border-[#6B7A4A]/25 bg-[#6B7A4A]/5 p-3">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B7A4A]" />
                <p className="text-[11px] leading-5 text-[#6B4A2E]">
                  التعديل سيُحدِّث حساب التكلفة التقديرية لكل المشاريع النشطة تلقائياً.
                </p>
              </div>
            </div>

            {errors.save && <p role="alert" className="mt-1 text-[11px] text-red-600">{errors.save}</p>}
            {/* Footer */}
            <div className="flex gap-2 border-t border-[#E5D5BF] bg-[#FAF3E8]/50 p-4">
              <button
                disabled={saving} onClick={onClose}
                className="flex-1 rounded-lg border border-[#E5D5BF] bg-white px-4 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
              >
                إلغاء
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    جاري الحفظ...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    {editing ? 'حفظ التعديلات' : 'إضافة المادة'}
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ============================================================
   Main
   ============================================================ */
export default function MaterialPricesPage({ userRole }: MaterialPricesPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const canEdit = userRole === 'engineer';

  const client = useQueryClient();
  const materials = useQuery({ queryKey: ['material-prices', 'current'], queryFn: loadMaterials, retry: 1 });
  const prices = materials.data ?? emptyPrices;
  const [query, setQuery] = useState('');
  const [trendFilter, setTrendFilter] = useState<TrendFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [formVersion, setFormVersion] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<Material | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [lastAction, setLastAction] = useState<{ id: string; previous: Material } | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const matches = useQuery({
    queryKey: ['material-prices', 'search', search],
    queryFn: () => getLatestMaterialPrices({ search }),
    enabled: Boolean(search), retry: 1,
  });
  const searching = Boolean(query.trim()) && (search !== query.trim() || matches.isPending);
  const loadFailed = materials.isError || (Boolean(query.trim()) && search === query.trim() && matches.isError);

  const searchRef = useRef<HTMLInputElement>(null);

  /* Ctrl+K */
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

  /* Toast auto-hide */
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  /* KPIs */
  const kpis = useMemo(() => {
    const totalValue = prices.reduce((s, p) => s + p.price * p.stock, 0);
    const upCount = prices.filter((p) => p.trend === 'up').length;
    const downCount = prices.filter((p) => p.trend === 'down').length;
    const avgChange =
      prices.length > 0
        ? prices.reduce((s, p) => s + changePercent(p.price, p.previousPrice), 0) / prices.length
        : 0;
    return { totalValue, upCount, downCount, avgChange };
  }, [prices]);

  /* Filter + sort */
  const filteredPrices = useMemo(() => {
    let list = prices;
    if (query.trim()) {
      const names = new Set(matches.data?.map(row => row.material_name));
      list = list.filter(p => names.has(p.material));
    }
    if (trendFilter !== 'all') list = list.filter((p) => p.trend === trendFilter);

    const sorted = [...list];
    switch (sortKey) {
      case 'name':
        sorted.sort((a, b) => a.material.localeCompare(b.material, 'ar'));
        break;
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'stock':
        sorted.sort((a, b) => b.stock - a.stock);
        break;
      case 'change':
        sorted.sort(
          (a, b) =>
            Math.abs(changePercent(b.price, b.previousPrice)) -
            Math.abs(changePercent(a.price, a.previousPrice))
        );
        break;
      case 'recent':
        sorted.sort((a, b) => +new Date(b.effectiveDate) - +new Date(a.effectiveDate));
        break;
    }
    return sorted;
  }, [prices, query, matches.data, trendFilter, sortKey]);

  /* Handlers */
  const handleAdd = () => {
    setEditingPrice(null);
    setFormVersion(n => n + 1);
    setIsModalOpen(true);
  };

  const handleEdit = (m: Material) => {
    if (!canEdit) return;
    setEditingPrice(m);
    setFormVersion(n => n + 1);
    setIsModalOpen(true);
  };

  const saveSnapshot = async (payload: MaterialPriceInput) => {
    const row = await createMaterialPrice(payload);
    await client.invalidateQueries({ queryKey: ['material-prices'] });
    return row;
  };

  const handleSave = async (form: MaterialFormData) => {
    if (!canEdit) return;
    const name = form.material.trim();
    const previous = prices.find(p => p.material === name);
    const row = await saveSnapshot({
      material_name: name, unit_price: form.price,
      engineering_coefficient: previous?.coefficient ?? editingPrice?.coefficient ?? '1.000',
      previous_price: form.previousPrice || null,
      stock: form.stock, source: form.source.trim(), unit: form.unit,
      effective_date: form.effectiveDate || null,
    });
    setLastAction(previous ? { id: row.id, previous } : null);
    setToast({ type: 'success', message: editingPrice ? 'تم تحديث سعر ' + form.material : 'تمت إضافة ' + form.material });
    if (!editingPrice) resetFilters();
    setIsModalOpen(false);
  };

  const handleUndo = async () => {
    if (!lastAction || !canEdit || undoing) return;
    const previous = lastAction.previous;
    setUndoing(true);
    try {
      await saveSnapshot({
        material_name: previous.material, unit_price: String(previous.price),
        engineering_coefficient: previous.coefficient, stock: String(previous.stock),
        unit: previous.unit, source: previous.source, effective_date: previous.effectiveDate,
      });
      setToast({ type: 'success', message: 'تم التراجع عن آخر تعديل' });
      setLastAction(null);
    } catch {
      setToast({ type: 'error', message: 'تعذّر التراجع عن آخر تعديل' });
    } finally {
      setUndoing(false);
    }
  };

  const handleExport = () => {
    const headers = ['id', 'material', 'unit', 'price', 'previousPrice', 'stock', 'source', 'effectiveDate'];
    const rows = prices.map((p) =>
      headers.map((h) => JSON.stringify((p as any)[h])).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `material-prices-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ type: 'success', message: 'تم تصدير الملف' });
  };

  const resetFilters = () => {
    setQuery('');
    setTrendFilter('all');
  };

  const hasActiveFilters = query.trim() !== '' || trendFilter !== 'all';

  /* ============================================================
     Render
     ============================================================ */
  return (
    <MainLayout userRole={userRole}>
      <motion.div
        className="space-y-6 pb-8"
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
          className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] p-6 text-white shadow-xl sm:p-8"
        >
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-10 h-56 w-56 rounded-full bg-[#E8B67A]/15 blur-3xl" />

          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold">
                <Calculator className="h-3.5 w-3.5 text-[#E8B67A]" />
                قاعدة أسعار المواد
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">أسعار المواد</h1>
              <p className="mt-2 max-w-xl text-sm text-white/75">
                {canEdit
                  ? 'حدّث أسعار المواد المحلية التي تُستخدم مباشرة في محرك التكاليف.'
                  : 'عرض أسعار المواد المحلية — وضع القراءة فقط.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {canEdit ? (
                <motion.button
                  whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                  onClick={handleAdd}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#B87333] to-[#E8B67A] px-4 py-2.5 text-xs font-extrabold text-[#2D1B0E] shadow-lg shadow-[#B87333]/30 transition hover:shadow-xl"
                >
                  <Plus className="h-4 w-4" />
                  مادة جديدة
                </motion.button>
              ) : (
                <span className="flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white/80">
                  <Lock className="h-4 w-4" />
                  قراءة فقط
                </span>
              )}
            </div>
          </div>
        </motion.header>

        {/* ============ INFO BANNER ============ */}
        <motion.div
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
            canEdit
              ? 'border-[#B87333]/25 bg-[#B87333]/5 text-[#6B4A2E]'
              : 'border-[#E5D5BF] bg-[#FAF3E8]/60 text-[#6B4A2E]'
          }`}
        >
          {canEdit ? (
            <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-[#B87333]" />
          ) : (
            <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[#96754F]" />
          )}
          <p className="leading-5">
            {canEdit
              ? 'الأسعار هنا تُستخدم في حساب التكلفة التقديرية (BOQ). كل تعديل يُسجَّل في سجل التدقيق.'
              : 'أنت في وضع القراءة فقط. لتعديل الأسعار، يرجى التواصل مع المهندس المدني.'}
          </p>
        </motion.div>

        {/* ============ KPI CARDS ============ */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KpiCard
            icon={Package}
            label="إجمالي المواد"
            value={String(prices.length)}
            accent="#6B3A1F"
          />
          <KpiCard
            icon={ArrowUpRight}
            label="مواد مرتفعة"
            value={String(kpis.upCount)}
            accent="#DC2626"
            trend={kpis.upCount > kpis.downCount ? 'up' : undefined}
          />
          <KpiCard
            icon={ArrowDownRight}
            label="مواد منخفضة"
            value={String(kpis.downCount)}
            accent="#6B7A4A"
          />
          <KpiCard
            icon={DollarSign}
            label="قيمة المخزون"
            value={`$${formatMoney(kpis.totalValue)}`}
            accent="#B87333"
            trend={kpis.avgChange > 0 ? 'up' : kpis.avgChange < 0 ? 'down' : undefined}
            trendValue={`${kpis.avgChange > 0 ? '+' : ''}${kpis.avgChange.toFixed(1)}%`}
          />
        </motion.section>

        {/* ============ TOOLBAR ============ */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#96754F]" />
              <input
                ref={searchRef}
                aria-label="بحث باسم المادة أو المصدر"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم المادة أو المصدر..."
                className="h-10 w-full rounded-lg border border-[#E5D5BF] bg-[#FAF3E8] pr-10 pl-16 text-sm text-[#2D1B0E] placeholder-[#96754F] transition focus:border-[#B87333] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
              />
              {query ? (
                <button
                  onClick={() => setQuery('')}
                  className="absolute left-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-[#96754F] hover:bg-[#E5D5BF]/50"
                  aria-label="مسح"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="absolute left-2 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded border border-[#E5D5BF] bg-[#FAF3E8] px-1.5 py-0.5 text-[10px] font-mono text-[#96754F] sm:flex">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              )}
            </div>

            {/* Sort */}
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-10 rounded-lg border border-[#E5D5BF] bg-white px-2.5 text-xs font-medium text-[#6B4A2E] outline-none transition hover:bg-[#FAF3E8] focus:border-[#B87333]"
              aria-label="ترتيب"
            >
              <option value="name">الاسم</option>
              <option value="price-asc">السعر ↑</option>
              <option value="price-desc">السعر ↓</option>
              <option value="stock">المخزون</option>
              <option value="change">التغيّر</option>
              <option value="recent">الأحدث</option>
            </select>

            {/* Export */}
            <button
              onClick={handleExport}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-[#E5D5BF] bg-white px-3 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
              title="تصدير CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">تصدير</span>
            </button>

            {/* View */}
            <div className="flex items-center gap-0.5 rounded-lg border border-[#E5D5BF] bg-white p-0.5">
              {[
                { id: 'cards' as const, icon: BarChart3, label: 'بطاقات' },
                { id: 'table' as const, icon: SortAsc, label: 'جدول' },
                { id: 'chart' as const, icon: LineChart, label: 'مخطط' },
              ].map((v) => {
                const Icon = v.icon;
                const active = viewMode === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setViewMode(v.id)}
                    className={`grid h-8 w-8 place-items-center rounded-md transition ${
                      active ? 'bg-[#6B3A1F] text-white shadow-sm' : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                    }`}
                    aria-label={v.label}
                    aria-pressed={active}
                    title={v.label}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trend chips */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-[#96754F]">الاتجاه:</span>
            {(['all', 'up', 'down', 'stable'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTrendFilter(t)}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                  trendFilter === t
                    ? 'border-[#B87333] bg-[#B87333] text-white'
                    : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40'
                }`}
              >
                {t === 'all' ? 'الكل' : TREND_STYLES[t].label}
              </button>
            ))}
            {canEdit && lastAction && prices.some(p => p.id === lastAction.id) && (
              <button
                disabled={undoing} onClick={handleUndo}
                className="ml-auto flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800 transition hover:bg-amber-100"
              >
                <Undo2 className="h-3 w-3" />
                تراجع
              </button>
            )}
          </div>
        </motion.section>

        {/* ============ RESULTS ============ */}
        <AnimatePresence mode="wait">
          {materials.isPending || searching || loadFailed ? (
            <motion.div key="state" role={loadFailed ? 'alert' : 'status'}
              className="rounded-2xl border border-[#E5D5BF] bg-white p-12 text-center shadow-sm">
              {loadFailed ? (
                <>
                  <p className="mt-1 text-sm text-[#96754F]">تعذّر تحميل أسعار المواد</p>
                  <button onClick={() => void client.invalidateQueries({ queryKey: ['material-prices'] })}
                    className="mt-4 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg">
                    إعادة المحاولة
                  </button>
                </>
              ) : 'جارٍ تحميل أسعار المواد...'}
            </motion.div>
          ) : filteredPrices.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-[#E5D5BF] bg-white p-12 text-center shadow-sm"
            >
              <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#FAF3E8] text-[#96754F]">
                <Package className="h-8 w-8" />
              </div>
              <h2 className="text-lg font-bold text-[#2D1B0E]">لا توجد مواد مطابقة</h2>
              <p className="mt-1 text-sm text-[#96754F]">
                {hasActiveFilters ? 'جرّب تعديل الفلاتر أو كلمة البحث' : 'ابدأ بإضافة أول مادة'}
              </p>
              {hasActiveFilters ? (
                <button
                  onClick={resetFilters}
                  className="mt-4 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  مسح الفلاتر
                </button>
              ) : (
                canEdit && (
                  <button
                    onClick={handleAdd}
                    className="mt-4 flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                  >
                    <Plus className="h-4 w-4" />
                    إضافة مادة
                  </button>
                )
              )}
            </motion.div>
          ) : viewMode === 'cards' ? (
            <motion.div
              key="cards"
              variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } }}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
            >
              {filteredPrices.map((price) => (
                <MaterialCard
                  key={price.id}
                  price={price}
                  canEdit={canEdit}
                  onEdit={() => handleEdit(price)}
                />
              ))}
            </motion.div>
          ) : viewMode === 'table' ? (
            <motion.div key="table" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <MaterialTable data={filteredPrices} canEdit={canEdit} onEdit={handleEdit} />
            </motion.div>
          ) : (
            <motion.div key="chart" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <MaterialChart data={filteredPrices} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ============ FOOTER ============ */}
        <div className="flex items-center gap-2 text-xs text-[#96754F]">
          <History className="h-4 w-4" />
          <p>
            آخر تحديث: {prices.length ? formatDate(prices[0].recordedAt) : '—'} — كل تعديل يُسجَّل في سجل التدقيق.
          </p>
        </div>
      </motion.div>

      {/* ============ TOAST ============ */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className={`fixed bottom-6 left-1/2 z-[110] flex -translate-x-1/2 items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold shadow-lg ${
              toast.type === 'success'
                ? 'border-[#6B7A4A]/30 bg-[#6B7A4A]/15 text-[#4D5938]'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {toast.type === 'success' ? (
              <Check className="h-4 w-4" strokeWidth={3} />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ MODAL ============ */}
      {canEdit && (
        <MaterialFormModal
          key={formVersion}
          open={isModalOpen}
          editing={editingPrice}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </MainLayout>
  );
}

/* ============================================================
   Sub-components
   ============================================================ */
function KpiCard({
  icon: Icon,
  label,
  value,
  accent,
  trend,
  trendValue,
}: {
  icon: typeof Package;
  label: string;
  value: string;
  accent: string;
  trend?: 'up' | 'down';
  trendValue?: string;
}) {
  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
      whileHover={{ y: -3 }}
      className="group relative overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm transition hover:border-[#B87333] hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-[#96754F]">{label}</p>
          <p className="mt-1.5 text-xl font-extrabold tracking-tight text-[#2D1B0E]">{value}</p>
          {trendValue && (
            <p
              className={`mt-1 flex items-center gap-1 text-[10px] font-bold ${
                trend === 'up' ? 'text-red-600' : trend === 'down' ? 'text-[#6B7A4A]' : 'text-[#96754F]'
              }`}
            >
              {trend === 'up' ? (
                <TrendingUp className="h-2.5 w-2.5" />
              ) : trend === 'down' ? (
                <TrendingDown className="h-2.5 w-2.5" />
              ) : null}
              {trendValue}
            </p>
          )}
        </div>
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg"
          style={{ backgroundColor: `${accent}15`, color: accent }}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div
        className="absolute inset-x-0 bottom-0 h-[2px] opacity-0 transition-opacity group-hover:opacity-100"
        style={{ background: accent }}
      />
    </motion.div>
  );
}

function MaterialCard({
  price,
  canEdit,
  onEdit,
}: {
  price: Material;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const trend = TREND_STYLES[price.trend];
  const TrendIcon = trend.icon;
  const change = changePercent(price.price, price.previousPrice);

  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
      className="h-full"
    >
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-[#B87333] hover:shadow-lg">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-extrabold text-[#2D1B0E]">{price.material}</h3>
            <p className="mt-0.5 text-[10px] text-[#96754F]">{price.source || 'غير محدد'}</p>
          </div>
          <span
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${trend.bg} ${trend.text}`}
          >
            <TrendIcon className="h-4 w-4" />
          </span>
        </div>

        <div className="mb-2 flex items-end justify-between">
          <div>
            <p className="text-[10px] text-[#96754F]">سعر الوحدة ({price.unit})</p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#6B3A1F] tabular-nums">
              ${formatPrice(price.price)}
            </p>
          </div>
          <Sparkline data={price.history} color={trend.color} />
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#E5D5BF]/60 pt-2.5 text-[10px]">
          <div>
            <p className="text-[#96754F]">المخزون</p>
            <p className="mt-0.5 font-bold text-[#2D1B0E] tabular-nums">
              {formatMoney(price.stock)} {price.unit}
            </p>
          </div>
          <div>
            <p className="text-[#96754F]">آخر تحديث</p>
            <p className="mt-0.5 font-bold text-[#2D1B0E]">{formatDate(price.effectiveDate)}</p>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-[#E5D5BF]/60 pt-2.5">
          {price.trend === 'stable' ? (
            <span className="text-[10px] font-bold text-[#96754F]">مستقر</span>
          ) : (
            <span
              className={`flex items-center gap-1 text-[10px] font-bold ${
                price.trend === 'up' ? 'text-red-600' : 'text-[#6B7A4A]'
              }`}
            >
              {price.trend === 'up' ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {change > 0 ? '+' : ''}
              {change.toFixed(1)}%
            </span>
          )}
          {canEdit && (
            <button
              onClick={onEdit}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold text-[#6B3A1F] transition hover:bg-[#FAF3E8]"
            >
              <Edit className="h-3 w-3" />
              تعديل
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function MaterialTable({
  data,
  canEdit,
  onEdit,
}: {
  data: Material[];
  canEdit: boolean;
  onEdit: (m: Material) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead className="bg-[#FAF3E8]">
            <tr>
              <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">المادة</th>
              <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">الوحدة</th>
              <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">المخزون</th>
              <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">السعر الحالي</th>
              <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">السابق</th>
              <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">الاتجاه</th>
              <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">المصدر</th>
              <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">التاريخ</th>
              {canEdit && <th className="px-3 py-3 text-center text-[11px] font-bold text-[#96754F]">إجراء</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((p) => {
              const trend = TREND_STYLES[p.trend];
              const change = changePercent(p.price, p.previousPrice);
              return (
                <tr
                  key={p.id}
                  className="border-t border-[#E5D5BF]/60 transition hover:bg-[#FAF3E8]/60"
                >
                  <td className="px-3 py-2.5 text-xs font-bold text-[#2D1B0E]">{p.material}</td>
                  <td className="px-3 py-2.5 text-xs text-[#6B4A2E]">{p.unit}</td>
                  <td className="px-3 py-2.5 text-xs text-[#6B4A2E] tabular-nums">{formatMoney(p.stock)}</td>
                  <td className="px-3 py-2.5 text-xs font-bold text-[#6B3A1F] tabular-nums">${formatPrice(p.price)}</td>
                  <td className="px-3 py-2.5 text-xs text-[#96754F] tabular-nums">${formatPrice(p.previousPrice)}</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex items-center gap-1 rounded-full ${trend.bg} ${trend.text} px-2 py-0.5 text-[10px] font-bold`}>
                      <trend.icon className="h-2.5 w-2.5" />
                      {p.trend === 'stable' ? 'مستقر' : `${change > 0 ? '+' : ''}${change.toFixed(1)}%`}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[10px] text-[#96754F]">{p.source || 'غير محدد'}</td>
                  <td className="px-3 py-2.5 text-[10px] text-[#96754F]">{formatDate(p.effectiveDate)}</td>
                  {canEdit && (
                    <td className="px-3 py-2.5 text-center">
                      <button
                        onClick={() => onEdit(p)}
                        className="grid h-6 w-6 place-items-center rounded text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#B87333]"
                        aria-label="تعديل"
                      >
                        <Edit className="h-3 w-3" />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MaterialChart({ data }: { data: Material[] }) {
  const maxPrice = Math.max(...data.map((p) => p.price), 1);
  return (
    <div className="rounded-2xl border border-[#E5D5BF] bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#2D1B0E]">
          <LineChart className="h-4 w-4 text-[#B87333]" />
          مقارنة الأسعار
        </h3>
        <span className="text-[10px] text-[#96754F]">
          الأعلى: ${formatPrice(maxPrice)}
        </span>
      </div>
      <div className="space-y-3">
        {data.map((p) => {
          const trend = TREND_STYLES[p.trend];
          return (
            <div key={p.id}>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#2D1B0E]">{p.material}</span>
                <span className="tabular-nums text-[#6B4A2E]">
                  ${formatPrice(p.price)} / {p.unit}
                </span>
              </div>
              <div className="relative h-2 overflow-hidden rounded-full bg-[#E5D5BF]">
                <motion.div
                  className="absolute inset-y-0 right-0 rounded-full"
                  style={{ background: `linear-gradient(to left, ${trend.color}, ${trend.color}99)` }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(p.price / maxPrice) * 100}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}