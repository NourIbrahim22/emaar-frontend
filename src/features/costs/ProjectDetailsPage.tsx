import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  MapPin,
  Calculator,
  Send,
  CheckCircle,
  AlertTriangle,
  FileDown,
  Edit3,
  Save,
  X,
  TrendingUp,
  User,
  Calendar,
  DollarSign,
  ShieldCheck,
  Loader2,
  Sparkles,
  ChevronLeft,
  History,
  Users,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';
import type { Project, ProjectStatus } from '../../types/project.types';

interface ProjectDetailsPageProps {
  userRole: UserRole;
}

interface BOQItem {
  id: number;
  material: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

const MOCK_PROJECTS: Record<
  string,
  Project & {
    beneficiaries: number;
    description: string;
    history: { ts: string; by: string; action: string }[];
  }
> = {
  'PRJ-001': {
    id: 'PRJ-001',
    name: 'إعادة بناء 200 وحدة سكنية',
    sector: 'housing',
    pcode: 'SY02',
    regionName: 'حلب - الجلوم',
    status: 'pending_engineer',
    expectedCost: 12500000,
    lowCost: 10800000,
    highCost: 14200000,
    verificationRate: 62,
    roiGrade: 'A',
    createdAt: '2026-02-10',
    createdBy: 'أحمد الخطيب',
    beneficiaries: 45000,
    description:
      'إعادة بناء 200 وحدة سكنية متضررة كلياً في حي الجلوم بحلب، مع توفير بنية تحتية متكاملة.',
    history: [
      { ts: '2026-02-10 09:15', by: 'أحمد الخطيب', action: 'إنشاء المشروع' },
      { ts: '2026-02-10 09:20', by: 'أحمد الخطيب', action: 'تعديل BOQ' },
      { ts: '2026-02-11 14:30', by: 'النظام', action: 'إرسال إلى المهندس' },
    ],
  },
  'PRJ-002': {
    id: 'PRJ-002',
    name: 'تأهيل مستشفى دوما',
    sector: 'health',
    pcode: 'SY14',
    regionName: 'ريف دمشق - دوما',
    status: 'approved',
    expectedCost: 4800000,
    lowCost: 4100000,
    highCost: 5200000,
    verificationRate: 85,
    roiGrade: 'A',
    createdAt: '2026-02-08',
    createdBy: 'أحمد الخطيب',
    beneficiaries: 120000,
    description:
      'تأهيل مستشفى دوما الوطني بسعة 120 سريراً مع أقسام طوارئ وعمليات.',
    history: [
      { ts: '2026-02-08 11:00', by: 'أحمد الخطيب', action: 'إنشاء المشروع' },
      { ts: '2026-02-09 16:45', by: 'م. سامر', action: 'اعتماد المشروع' },
    ],
  },
  'PRJ-003': {
    id: 'PRJ-003',
    name: 'فتح طريق حلب - دمشق',
    sector: 'infrastructure',
    pcode: 'SY02',
    regionName: 'حلب',
    status: 'completed',
    expectedCost: 2100000,
    lowCost: 1950000,
    highCost: 2300000,
    verificationRate: 100,
    roiGrade: 'B',
    createdAt: '2025-12-15',
    createdBy: 'أحمد الخطيب',
    beneficiaries: 500000,
    description: 'إعادة فتح الطريق الدولي حلب - دمشق بطول 355 كم.',
    history: [
      { ts: '2025-12-15 08:00', by: 'أحمد الخطيب', action: 'إنشاء المشروع' },
      { ts: '2026-01-20 10:00', by: 'م. ليلى', action: 'اعتماد المشروع' },
      { ts: '2026-02-01 17:00', by: 'النظام', action: 'إكمال المشروع' },
    ],
  },
};

const BOQ_BY_SECTOR: Record<string, BOQItem[]> = {
  housing: [
    { id: 1, material: 'أسمنت', quantity: 1250, unit: 'طن', unitPrice: 85 },
    { id: 2, material: 'حديد تسليح', quantity: 320, unit: 'طن', unitPrice: 620 },
    { id: 3, material: 'رمل', quantity: 4500, unit: 'م³', unitPrice: 12 },
    { id: 4, material: 'حصى', quantity: 3200, unit: 'م³', unitPrice: 15 },
    { id: 5, material: 'طوب', quantity: 85000, unit: 'وحدة', unitPrice: 0.35 },
    { id: 6, material: 'عمالة', quantity: 12000, unit: 'ساعة', unitPrice: 3.5 },
  ],
  health: [
    { id: 1, material: 'أسمنت', quantity: 850, unit: 'طن', unitPrice: 85 },
    { id: 2, material: 'حديد تسليح', quantity: 210, unit: 'طن', unitPrice: 620 },
    { id: 3, material: 'زجاج طبي', quantity: 320, unit: 'م²', unitPrice: 45 },
    { id: 4, material: 'أجهزة طبية', quantity: 25, unit: 'جهاز', unitPrice: 35000 },
    { id: 5, material: 'عمالة متخصصة', quantity: 8000, unit: 'ساعة', unitPrice: 8 },
  ],
  education: [
    { id: 1, material: 'أسمنت', quantity: 600, unit: 'طن', unitPrice: 85 },
    { id: 2, material: 'حديد تسليح', quantity: 150, unit: 'طن', unitPrice: 620 },
    { id: 3, material: 'أثاث مدرسي', quantity: 1200, unit: 'وحدة', unitPrice: 120 },
    { id: 4, material: 'سبورات ذكية', quantity: 40, unit: 'وحدة', unitPrice: 850 },
    { id: 5, material: 'عمالة', quantity: 5000, unit: 'ساعة', unitPrice: 3.5 },
  ],
  infrastructure: [
    { id: 1, material: 'إسفلت', quantity: 4500, unit: 'طن', unitPrice: 95 },
    { id: 2, material: 'حديد تسليح', quantity: 180, unit: 'طن', unitPrice: 620 },
    { id: 3, material: 'أنابيب', quantity: 2200, unit: 'م', unitPrice: 32 },
    { id: 4, material: 'عمالة', quantity: 15000, unit: 'ساعة', unitPrice: 3.5 },
  ],
};

const SECTOR_LABELS: Record<string, string> = {
  housing: 'سكني',
  health: 'صحي',
  education: 'تعليمي',
  infrastructure: 'بنية تحتية',
};

const STATUS_STYLES: Record<
  ProjectStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  draft: { label: 'مسودة', bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500' },
  pending_engineer: {
    label: 'بانتظار المهندس',
    bg: 'bg-amber-100',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
  },
  approved: {
    label: 'معتمد',
    bg: 'bg-[#6B7A4A]/15',
    text: 'text-[#6B7A4A]',
    dot: 'bg-[#6B7A4A]',
  },
  in_progress: {
    label: 'قيد التنفيذ',
    bg: 'bg-[#4A6372]/15',
    text: 'text-[#4A6372]',
    dot: 'bg-[#4A6372]',
  },
  completed: {
    label: 'مكتمل',
    bg: 'bg-[#6B3A1F]/15',
    text: 'text-[#6B3A1F]',
    dot: 'bg-[#6B3A1F]',
  },
};

const ROI_STYLES: Record<string, string> = {
  A: 'from-[#6B7A4A] to-[#4D5938]',
  B: 'from-[#B87333] to-[#8B4513]',
  C: 'from-[#96754F] to-[#6B4A2E]',
};

const formatMoney = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('ar-SY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(d));

const cloneBOQ = (items: BOQItem[]) => items.map((i) => ({ ...i }));

const pageVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function ProjectDetailsPage({ userRole }: ProjectDetailsPageProps) {
  const { id } = useParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<(typeof MOCK_PROJECTS)[string] | null>(null);
  const [boqItems, setBoqItems] = useState<BOQItem[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [hasCalculated, setHasCalculated] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [showSendConfirm, setShowSendConfirm] = useState(false);

  const calcTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sentTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      const found = id ? MOCK_PROJECTS[id] : null;
      setProject(found ?? null);
      if (found) {
        setBoqItems(cloneBOQ(BOQ_BY_SECTOR[found.sector] ?? BOQ_BY_SECTOR.housing));
      }
      setLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, [id]);

  useEffect(() => {
    return () => {
      if (calcTimeoutRef.current) clearTimeout(calcTimeoutRef.current);
      if (sentTimeoutRef.current) clearTimeout(sentTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!showSendConfirm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSendConfirm(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSendConfirm]);

  const totalBOQ = useMemo(
    () => boqItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0),
    [boqItems]
  );

  const metrics = useMemo(() => {
    if (!project) return null;
    const confidenceRate = 0.87;
    const expected = totalBOQ;
    const low = expected * (1 - (1 - confidenceRate) * 0.5);
    const high = expected * (1 + (1 - confidenceRate) * 0.5);
    const beneficiaries = project.beneficiaries;
    const roi = (beneficiaries * 1.5) / (expected / 1000);
    const roiGrade = roi > 100 ? 'A' : roi > 50 ? 'B' : 'C';
    const verifiedAmount = (expected * project.verificationRate) / 100;
    return {
      confidenceRate,
      expected,
      low,
      high,
      beneficiaries,
      roi,
      roiGrade,
      verifiedAmount,
      variancePercent: Math.round(((high - low) / expected) * 100 / 2),
    };
  }, [project, totalBOQ]);

  const handleEdit = useCallback((itemId: number, current: number) => {
    setEditingId(itemId);
    setEditValue(String(current));
  }, []);

  const handleSave = useCallback(
    (itemId: number) => {
      const val = parseFloat(editValue);
      if (isNaN(val) || val < 0) {
        setEditingId(null);
        return;
      }
      setBoqItems((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, unitPrice: val } : i))
      );
      setEditingId(null);
    },
    [editValue]
  );

  const handleCalculate = () => {
    setIsCalculating(true);
    calcTimeoutRef.current = setTimeout(() => {
      setIsCalculating(false);
      setHasCalculated(true);
    }, 1200);
  };

  const handleSend = () => {
    setShowSendConfirm(false);
    setIsSent(true);
    sentTimeoutRef.current = setTimeout(() => setIsSent(false), 4000);
  };

  const handleExport = () => {
    if (!project || !metrics) return;
    const payload = {
      project,
      boq: boqItems,
      metrics,
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project-${project.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <MainLayout userRole={userRole}>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#B87333]" />
            <p className="mt-3 text-sm text-[#96754F]">جاري تحميل المشروع...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!project || !metrics) {
    return (
      <MainLayout userRole={userRole}>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="max-w-md text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#FAF3E8] text-[#96754F]">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-extrabold text-[#2D1B0E]">المشروع غير موجود</h1>
            <p className="mt-2 text-sm text-[#6B4A2E]">
              لا يمكن العثور على المشروع "{id}".
            </p>
            <Link
              to="/costs"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
            >
              <ArrowRight className="h-4 w-4" />
              العودة إلى المشاريع
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  const status = STATUS_STYLES[project.status];

  return (
    <MainLayout userRole={userRole}>
      <motion.div
        className="space-y-6 pb-8"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.header variants={itemVariants}>
          <nav className="mb-3 flex items-center gap-1.5 text-xs text-[#96754F]">
            <Link to="/costs" className="transition hover:text-[#6B3A1F]">
              المشاريع
            </Link>
            <ChevronLeft className="h-3 w-3" />
            <span className="font-bold text-[#2D1B0E]">{project.id}</span>
          </nav>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] p-5 text-white shadow-xl sm:p-6">
            <div className="pointer-events-none absolute -left-10 -top-20 h-48 w-48 rounded-full bg-[#B87333]/20 blur-3xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full ${status.bg} px-2.5 py-1 text-[10px] font-bold ${status.text}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/80">
                    {SECTOR_LABELS[project.sector]}
                  </span>
                  {project.roiGrade && (
                    <span
                      className={`inline-grid h-5 w-5 place-items-center rounded-full bg-gradient-to-br ${ROI_STYLES[project.roiGrade]} text-[9px] font-bold`}
                    >
                      {project.roiGrade}
                    </span>
                  )}
                </div>
                <h1 className="text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">
                  {project.name}
                </h1>
                {project.description && (
                  <p className="mt-2 max-w-2xl text-xs leading-6 text-white/70">
                    {project.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/60">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {project.regionName}
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {project.createdBy}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(project.createdAt)}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  onClick={handleExport}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
                  aria-label="تصدير"
                >
                  <FileDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.header>

        <motion.section
          variants={itemVariants}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KpiChip
            icon={DollarSign}
            label="التكلفة المتوقعة"
            value={`$${formatMoney(totalBOQ)}`}
            accent="#6B3A1F"
          />
          <KpiChip
            icon={ShieldCheck}
            label="نسبة التحقق"
            value={`${project.verificationRate}%`}
            accent="#6B7A4A"
          />
          <KpiChip
            icon={Users}
            label="المستفيدون"
            value={formatMoney(project.beneficiaries)}
            accent="#4A6372"
          />
          <KpiChip
            icon={TrendingUp}
            label="تصنيف ROI"
            value={project.roiGrade ?? '—'}
            accent="#B87333"
          />
        </motion.section>

        <motion.section
          variants={itemVariants}
          className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5D5BF] p-4 sm:p-5">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#2D1B0E]">
                <Calculator className="h-4 w-4 text-[#B87333]" />
                جدول الكميات والمواد (BOQ)
              </h2>
              <p className="mt-0.5 text-[11px] text-[#96754F]">
                عدّل أسعار الوحدات قبل حساب التكلفة
              </p>
            </div>
            <button
              onClick={handleCalculate}
              disabled={isCalculating}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-60"
            >
              {isCalculating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري الحساب...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  حساب التكلفة
                </>
              )}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-[#FAF3E8]">
                <tr>
                  <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">المادة</th>
                  <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">الكمية</th>
                  <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">الوحدة</th>
                  <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">سعر الوحدة</th>
                  <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">الإجمالي</th>
                  <th className="px-3 py-3 text-center text-[11px] font-bold text-[#96754F]">
                    إجراء
                  </th>
                </tr>
              </thead>
              <tbody>
                {boqItems.map((item) => (
                  <tr
                    key={item.id}
                    className="border-t border-[#E5D5BF]/60 transition hover:bg-[#FAF3E8]/60"
                  >
                    <td className="px-3 py-2.5 text-xs font-bold text-[#2D1B0E]">
                      {item.material}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#6B4A2E] tabular-nums">
                      {item.quantity.toLocaleString('en-US')}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#96754F]">{item.unit}</td>
                    <td className="px-3 py-2.5">
                      {editingId === item.id ? (
                        <input
                          type="number"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSave(item.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="w-20 rounded border border-[#B87333] px-1.5 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-[#B87333]/30"
                        />
                      ) : (
                        <span className="text-xs text-[#6B4A2E] tabular-nums">
                          ${item.unitPrice}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-bold text-[#6B3A1F] tabular-nums">
                      ${formatMoney(item.quantity * item.unitPrice)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {editingId === item.id ? (
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleSave(item.id)}
                            className="grid h-6 w-6 place-items-center rounded bg-[#6B7A4A]/15 text-[#6B7A4A] transition hover:bg-[#6B7A4A]/25"
                            aria-label="حفظ"
                          >
                            <Save className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="grid h-6 w-6 place-items-center rounded bg-red-50 text-red-600 transition hover:bg-red-100"
                            aria-label="إلغاء"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleEdit(item.id, item.unitPrice)}
                          className="grid h-6 w-6 place-items-center rounded text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#B87333]"
                          aria-label="تعديل"
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#FAF3E8]">
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-3 text-left text-xs font-bold text-[#2D1B0E]"
                  >
                    الإجمالي الكلي
                  </td>
                  <td className="px-3 py-3 text-left text-sm font-extrabold text-[#6B3A1F] tabular-nums">
                    ${formatMoney(totalBOQ)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </motion.section>

        <AnimatePresence>
          {hasCalculated && metrics && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="relative overflow-hidden rounded-2xl border border-[#E5D5BF] bg-gradient-to-br from-white to-[#FAF3E8] p-5 shadow-sm">
                  <div className="absolute inset-y-0 right-0 w-1 bg-gradient-to-b from-[#B87333] to-[#6B3A1F]" />
                  <p className="text-[11px] font-bold text-[#96754F]">التكلفة المتوقعة</p>
                  <p className="mt-2 text-2xl font-extrabold text-[#2D1B0E] tabular-nums">
                    ${formatMoney(metrics.expected)}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5D5BF] bg-white p-5 shadow-sm">
                  <p className="text-[11px] font-bold text-[#96754F]">نطاق عدم اليقين</p>
                  <div className="mt-2 space-y-1.5">
                    <Row label="منخفض" value={`$${formatMoney(metrics.low)}`} color="#6B7A4A" />
                    <Row
                      label="متوقع"
                      value={`$${formatMoney(metrics.expected)}`}
                      color="#B87333"
                      bold
                    />
                    <Row label="مرتفع" value={`$${formatMoney(metrics.high)}`} color="#B91C1C" />
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E5D5BF] bg-white p-5 shadow-sm">
                  <p className="text-[11px] font-bold text-[#96754F]">نسبة التحقق الميداني</p>
                  <div className="mt-2 flex items-center gap-3">
                    <p className="text-2xl font-extrabold text-[#2D1B0E]">
                      {project.verificationRate}%
                    </p>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5D5BF]">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#B87333] to-[#6B3A1F]"
                        style={{ width: `${project.verificationRate}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-gradient-to-br from-white to-[#FAF3E8] p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white shadow-md">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#2D1B0E]">
                        مؤشر العائد على الإعمار (ROI)
                      </h3>
                      <p className="text-[10px] text-[#96754F]">
                        بناءً على التكلفة وعدد المستفيدين
                      </p>
                    </div>
                  </div>
                  <div className="text-center">
                    <p
                      className={`text-3xl font-extrabold ${
                        metrics.roiGrade === 'A'
                          ? 'text-[#6B7A4A]'
                          : metrics.roiGrade === 'B'
                          ? 'text-[#B87333]'
                          : 'text-[#96754F]'
                      }`}
                    >
                      {metrics.roiGrade}
                    </p>
                    <p className="text-[10px] text-[#96754F]">التصنيف</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#E5D5BF] pt-3">
                  <div>
                    <p className="text-[10px] text-[#96754F]">التكلفة</p>
                    <p className="mt-0.5 text-xs font-bold text-[#2D1B0E]">
                      ${formatMoney(metrics.expected)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#96754F]">المستفيدون</p>
                    <p className="mt-0.5 text-xs font-bold text-[#2D1B0E]">
                      {metrics.beneficiaries.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#96754F]">نسبة ROI</p>
                    <p className="mt-0.5 text-xs font-bold text-[#2D1B0E]">
                      {metrics.roi.toFixed(1)}
                    </p>
                  </div>
                </div>
              </div>

              {project.verificationRate < 80 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div>
                    <p className="text-xs font-bold text-amber-900">
                      تنبيه: نسبة التحقق الميداني منخفضة
                    </p>
                    <p className="mt-0.5 text-[11px] leading-5 text-amber-800">
                      {100 - project.verificationRate}% من التقييمات لم يتم التحقق منها
                      ميدانياً.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={handleExport}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E5D5BF] bg-white px-4 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  تصدير التقرير
                </button>
                <button
                  onClick={() => setShowSendConfirm(true)}
                  disabled={isSent}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-60"
                >
                  {isSent ? (
                    <>
                      <CheckCircle className="h-3.5 w-3.5" />
                      تم الإرسال
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      إرسال للمهندس
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.section
          variants={itemVariants}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm sm:p-5"
        >
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#2D1B0E]">
            <History className="h-4 w-4 text-[#B87333]" />
            سجل المشروع
          </h2>
          <ol className="relative space-y-3 border-r border-[#E5D5BF] pr-4">
            {project.history.map((h, i) => (
              <li key={i} className="relative">
                <span className="absolute -right-[21px] top-1 h-2 w-2 rounded-full bg-[#B87333] ring-2 ring-white" />
                <p className="text-xs font-bold text-[#2D1B0E]">{h.action}</p>
                <p className="text-[10px] text-[#96754F]">
                  {h.ts} · {h.by}
                </p>
              </li>
            ))}
          </ol>
        </motion.section>
      </motion.div>

      <AnimatePresence>
        {showSendConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
            onMouseDown={(e) => e.target === e.currentTarget && setShowSendConfirm(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 20 }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
              role="dialog"
              aria-modal="true"
            >
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-[#6B7A4A]/10 text-[#6B7A4A]">
                <Send className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-[#2D1B0E]">إرسال للمهندس؟</h2>
              <p className="mt-1 text-xs leading-6 text-[#6B4A2E]">
                سيتم إرسال التقرير مع BOQ والتكلفة التقديرية إلى المهندس المدني.
              </p>
              <div className="mt-5 flex gap-2">
                <button
                  onClick={() => setShowSendConfirm(false)}
                  className="flex-1 rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSend}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#6B7A4A] to-[#4D5938] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  <CheckCircle className="h-3.5 w-3.5" />
                  تأكيد
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}

function KpiChip({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof DollarSign;
  label: string;
  value: string;
  accent: string;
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
    </div>
  );
}

function Row({
  label,
  value,
  color,
  bold,
}: {
  label: string;
  value: string;
  color: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-[11px]">
      <span className="flex items-center gap-1 text-[#96754F]">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </span>
      <span
        className={`tabular-nums ${bold ? 'font-extrabold text-[#2D1B0E]' : 'font-medium text-[#6B4A2E]'}`}
      >
        {value}
      </span>
    </div>
  );
}