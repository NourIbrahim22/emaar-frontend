// TODO(costs): connect project APIs when available.
import { boundaryLists } from '../../lib/mapData';
import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  FolderKanban,
  MapPin,
  Calculator,
  Send,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
  DollarSign,
  ShieldCheck,
  ArrowLeftRight,
  Info,
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import MapView from '../../components/map/MapView';
import admin1Url from '../../assets/syr_admin1.geojson?url';
import admin2Url from '../../assets/syr_admin2.geojson?url';
import admin3Url from '../../assets/syr_admin3.geojson?url';
import type { Project, ProjectStatus } from '../../types/project.types';

/* ============================================================
   Props
   ============================================================ */
interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (project: Project) => void;
}

/* ============================================================
   Types
   ============================================================ */
interface AdminUnit {
  pcode: string;
  name: string;
  parentPcode?: string;
}

interface BOQItem {
  id: number;
  material: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

type Sector = 'housing' | 'health' | 'education' | 'infrastructure';

interface FormErrors {
  projectName?: string;
  governorate?: string;
  calculation?: string;
}

/* ============================================================
   Constants
   ============================================================ */
const INITIAL_BOQ: BOQItem[] = [
  { id: 1, material: 'أسمنت', quantity: 1250, unit: 'طن', unitPrice: 85 },
  { id: 2, material: 'حديد تسليح', quantity: 320, unit: 'طن', unitPrice: 620 },
  { id: 3, material: 'رمل', quantity: 4500, unit: 'م³', unitPrice: 12 },
  { id: 4, material: 'حصى', quantity: 3200, unit: 'م³', unitPrice: 15 },
  { id: 5, material: 'طوب', quantity: 85000, unit: 'وحدة', unitPrice: 0.35 },
  { id: 6, material: 'عمالة', quantity: 12000, unit: 'ساعة', unitPrice: 3.5 },
];

const STEPS = [
  { num: 1, label: 'المعلومات', icon: FolderKanban },
  { num: 2, label: 'المنطقة', icon: MapPin },
  { num: 3, label: 'BOQ', icon: Calculator },
  { num: 4, label: 'المراجعة', icon: Send },
] as const;

const SECTOR_OPTIONS: { value: Sector; label: string }[] = [
  { value: 'housing', label: 'سكني' },
  { value: 'health', label: 'صحي' },
  { value: 'education', label: 'تعليمي' },
  { value: 'infrastructure', label: 'بنية تحتية' },
];

/* ============================================================
   Helpers
   ============================================================ */
const formatMoney = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);

const genProjectId = () =>
  `PRJ-${Date.now().toString(36).toUpperCase().slice(-6)}`;

const cloneBOQ = (items: BOQItem[]): BOQItem[] => items.map((i) => ({ ...i }));

/* ============================================================
   Main
   ============================================================ */
export default function CreateProjectModal({
  isOpen,
  onClose,
  onCreated,
}: CreateProjectModalProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  /* ---------- Step ---------- */
  const [step, setStep] = useState(1);

  /* ---------- Form ---------- */
  const [projectName, setProjectName] = useState('');
  const [sector, setSector] = useState<Sector>('housing');
  const [description, setDescription] = useState('');
  const [boqItems, setBoqItems] = useState<BOQItem[]>(() => cloneBOQ(INITIAL_BOQ));
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [hasCalculated, setHasCalculated] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  /* ---------- Admin units ---------- */
  const [governorates, setGovernorates] = useState<AdminUnit[]>([]);
  const [districts, setDistricts] = useState<AdminUnit[]>([]);
  const [subdistricts, setSubdistricts] = useState<AdminUnit[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [selectedGovernorate, setSelectedGovernorate] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedSubdistrict, setSelectedSubdistrict] = useState('');

  /* ---------- Refs ---------- */
  const nameInputRef = useRef<HTMLInputElement>(null);
  const calcTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ============================================================
     Load admin data
     ============================================================ */
  useEffect(() => {
    if (!isOpen) return;

    const ac = new AbortController();
    setDataLoading(true);
    setDataError(null);

    (async () => {
      try {
        const [a1, a2, a3] = await Promise.all([
          fetch(admin1Url, { signal: ac.signal }).then((r) => r.json()),
          fetch(admin2Url, { signal: ac.signal }).then((r) => r.json()),
          fetch(admin3Url, { signal: ac.signal }).then((r) => r.json()),
        ]);

        const lists = await boundaryLists([a1, a2, a3]);
        if (ac.signal.aborted) return;
        setGovernorates(lists[0]);
        setDistricts(lists[1]);
        setSubdistricts(lists[2]);
        setDataLoading(false);
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setDataError('تعذّر تحميل بيانات التقسيمات الإدارية.');
          setDataLoading(false);
        }
      }
    })();

    return () => ac.abort();
  }, [isOpen]);

  /* ============================================================
     Reset on close
     ============================================================ */
  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setProjectName('');
      setSector('housing');
      setDescription('');
      setBoqItems(cloneBOQ(INITIAL_BOQ));
      setHasCalculated(false);
      setIsCalculating(false);
      setSelectedGovernorate('');
      setSelectedDistrict('');
      setSelectedSubdistrict('');
      setEditingId(null);
      setErrors({});
      if (calcTimeoutRef.current) clearTimeout(calcTimeoutRef.current);
    }
  }, [isOpen]);

  /* ============================================================
     Autofocus step 1
     ============================================================ */
  useEffect(() => {
    if (isOpen && step === 1) {
      const t = setTimeout(() => nameInputRef.current?.focus(), 200);
      return () => clearTimeout(t);
    }
  }, [isOpen, step]);

  /* ============================================================
     Esc + body scroll lock
     ============================================================ */
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  /* ============================================================
     Cleanup calc timeout
     ============================================================ */
  useEffect(() => {
    return () => {
      if (calcTimeoutRef.current) clearTimeout(calcTimeoutRef.current);
    };
  }, []);

  /* ============================================================
     Derived
     ============================================================ */
  const filteredDistricts = useMemo(
    () =>
      selectedGovernorate
        ? districts.filter((d) => d.parentPcode === selectedGovernorate)
        : districts,
    [districts, selectedGovernorate]
  );

  const filteredSubdistricts = useMemo(() => {
    if (selectedDistrict) {
      return subdistricts.filter((s) => s.parentPcode === selectedDistrict);
    }
    if (selectedGovernorate) {
      return subdistricts.filter((s) => {
        const district = districts.find((d) => d.pcode === s.parentPcode);
        return district?.parentPcode === selectedGovernorate;
      });
    }
    return subdistricts;
  }, [subdistricts, districts, selectedDistrict, selectedGovernorate]);

  const mapFilter = useMemo(() => {
    if (selectedSubdistrict)
      return { pcode: selectedSubdistrict, level: 'adm3' as const };
    if (selectedDistrict)
      return { pcode: selectedDistrict, level: 'adm2' as const };
    if (selectedGovernorate)
      return { pcode: selectedGovernorate, level: 'adm1' as const };
    return { pcode: undefined, level: undefined };
  }, [selectedSubdistrict, selectedDistrict, selectedGovernorate]);

  const totalBOQ = useMemo(
    () => boqItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0),
    [boqItems]
  );

  const lowCost = Math.round(totalBOQ * 0.9);
  const highCost = Math.round(totalBOQ * 1.1);

  /* ============================================================
     Validation
     ============================================================ */
  const validateStep = (s: number): boolean => {
    const e: FormErrors = {};
    if (s === 1) {
      if (!projectName.trim()) e.projectName = 'اسم المشروع مطلوب';
      else if (projectName.trim().length < 3)
        e.projectName = 'الاسم قصير جداً';
    }
    if (s === 2) {
      if (!selectedGovernorate) e.governorate = 'المحافظة مطلوبة';
    }
    if (s === 4) {
      if (!hasCalculated) e.calculation = 'احسب التكلفة أولاً';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ============================================================
     Handlers
     ============================================================ */
  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleBack = () => setStep((s) => Math.max(1, s - 1));

  const handleEdit = (itemId: number, currentPrice: number) => {
    setEditingId(itemId);
    setEditValue(String(currentPrice));
  };

  const handleSave = (itemId: number) => {
    const newPrice = parseFloat(editValue);
    if (isNaN(newPrice) || newPrice < 0) {
      setEditingId(null);
      return;
    }
    setBoqItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, unitPrice: newPrice } : it))
    );
    setEditingId(null);
  };

  const handleCalculate = () => {
    setIsCalculating(true);
    calcTimeoutRef.current = setTimeout(() => {
      setIsCalculating(false);
      setHasCalculated(true);
    }, 1200);
  };

  const handleSubmit = () => {
    if (!validateStep(4)) return;
    if (!hasCalculated) return;

    const govName =
      governorates.find((g) => g.pcode === selectedGovernorate)?.name ?? '';
    const distName =
      districts.find((d) => d.pcode === selectedDistrict)?.name ?? '';
    const subName =
      subdistricts.find((s) => s.pcode === selectedSubdistrict)?.name ?? '';

    const regionParts = [govName, distName, subName].filter(Boolean);

    const newProject: Project = {
      id: genProjectId(),
      name: projectName.trim(),
      sector,
      pcode: mapFilter.pcode ?? '',
      regionName: regionParts.join(' - ') || 'غير محددة',
      status: 'pending_engineer' as ProjectStatus,
      expectedCost: totalBOQ,
      lowCost,
      highCost,
      verificationRate: 62,
      roiGrade: totalBOQ > 5_000_000 ? 'A' : totalBOQ > 2_000_000 ? 'B' : 'C',
      createdAt: new Date().toISOString(),
      createdBy: 'أحمد الخطيب',
    };

    onCreated(newProject);
  };

  /* ============================================================
     Render
     ============================================================ */
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-[#FAF3E8] shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-title"
          >
            {/* ================= HEADER ================= */}
            <header className="border-b border-[#E5D5BF] bg-white p-5 sm:p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white shadow-md">
                    <FolderKanban className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="create-project-title"
                      className="text-lg font-extrabold text-[#2D1B0E] sm:text-xl"
                    >
                      إنشاء مشروع جديد
                    </h2>
                    <p className="mt-0.5 text-xs text-[#96754F]">
                      الخطوة {step} من 4 · {STEPS[step - 1].label}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="grid h-9 w-9 place-items-center rounded-lg text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
                  aria-label="إغلاق"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Progress steps */}
              <div className="flex items-center gap-1">
                {STEPS.map((s, idx) => {
                  const Icon = s.icon;
                  const isCompleted = step > s.num;
                  const isActive = step === s.num;
                  return (
                    <div key={s.num} className="flex flex-1 items-center">
                      <div className="flex items-center gap-2">
                        <motion.div
                          animate={{
                            scale: isActive ? 1.05 : 1,
                          }}
                          className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold transition ${
                            isCompleted
                              ? 'bg-gradient-to-br from-[#6B7A4A] to-[#4D5938] text-white shadow-md'
                              : isActive
                              ? 'bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white shadow-md'
                              : 'bg-[#E5D5BF] text-[#96754F]'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="h-4 w-4" strokeWidth={3} />
                          ) : (
                            <Icon className="h-3.5 w-3.5" />
                          )}
                        </motion.div>
                        <span
                          className={`hidden text-[11px] font-bold sm:inline ${
                            isActive
                              ? 'text-[#6B3A1F]'
                              : isCompleted
                              ? 'text-[#6B7A4A]'
                              : 'text-[#96754F]'
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                      {idx < STEPS.length - 1 && (
                        <div className="mx-2 flex-1">
                          <div className="h-0.5 overflow-hidden rounded-full bg-[#E5D5BF]">
                            <motion.div
                              className="h-full rounded-full bg-gradient-to-l from-[#B87333] to-[#6B7A4A]"
                              initial={false}
                              animate={{ width: step > s.num ? '100%' : '0%' }}
                              transition={{ duration: 0.4 }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </header>

            {/* ================= BODY ================= */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {/* Loading */}
              {dataLoading && step === 2 && (
                <div className="flex flex-col items-center justify-center py-20">
                  <Loader2 className="h-8 w-8 animate-spin text-[#B87333]" />
                  <p className="mt-3 text-sm text-[#96754F]">جاري تحميل البيانات...</p>
                </div>
              )}

              {/* Error */}
              {dataError && step === 2 && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <p className="text-sm text-red-700">{dataError}</p>
                </div>
              )}

              {/* Step 1: Info */}
              {!dataLoading && step === 1 && (
                <motion.div
                  key="s1"
                  initial={shouldReduceMotion ? false : { opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-5"
                >
                  <div>
                    <label className="mb-2 block text-sm font-bold text-[#2D1B0E]">
                      اسم المشروع <span className="text-red-500">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      type="text"
                      value={projectName}
                      onChange={(e) => {
                        setProjectName(e.target.value);
                        if (errors.projectName) setErrors({});
                      }}
                      placeholder="مثال: إعادة بناء 200 وحدة سكنية"
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-[#2D1B0E] placeholder-[#96754F] transition focus:outline-none focus:ring-2 ${
                        errors.projectName
                          ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                          : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/20'
                      }`}
                    />
                    {errors.projectName && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600">
                        <AlertCircle className="h-3 w-3" />
                        {errors.projectName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-[#2D1B0E]">
                      القطاع
                    </label>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {SECTOR_OPTIONS.map((opt) => {
                        const active = sector === opt.value;
                        return (
                          <motion.button
                            key={opt.value}
                            type="button"
                            onClick={() => setSector(opt.value)}
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-bold transition ${
                              active
                                ? 'border-[#B87333] bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5] text-[#6B3A1F] shadow-sm'
                                : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#E8B67A]'
                            }`}
                            aria-pressed={active}
                          >
                            {active && <Check className="h-3 w-3" strokeWidth={3} />}
                            {opt.label}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-[#2D1B0E]">
                      الوصف (اختياري)
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="وصف مختصر للمشروع وأهدافه..."
                      rows={3}
                      className="w-full resize-none rounded-lg border border-[#E5D5BF] bg-white px-3 py-2.5 text-sm text-[#2D1B0E] placeholder-[#96754F] transition focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20"
                    />
                  </div>
                </motion.div>
              )}

              {/* Step 2: Location */}
              {!dataLoading && !dataError && step === 2 && (
                <motion.div
                  key="s2"
                  initial={shouldReduceMotion ? false : { opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#6B4A2E]">
                        المحافظة <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={selectedGovernorate}
                        onChange={(e) => {
                          setSelectedGovernorate(e.target.value);
                          setSelectedDistrict('');
                          setSelectedSubdistrict('');
                          if (errors.governorate) setErrors({});
                        }}
                        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#2D1B0E] transition focus:outline-none focus:ring-2 ${
                          errors.governorate
                            ? 'border-red-300 focus:ring-red-500/20'
                            : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/20'
                        }`}
                      >
                        <option value="">اختر المحافظة</option>
                        {governorates.map((g) => (
                          <option key={g.pcode} value={g.pcode}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#6B4A2E]">
                        المنطقة
                      </label>
                      <select
                        value={selectedDistrict}
                        onChange={(e) => {
                          setSelectedDistrict(e.target.value);
                          setSelectedSubdistrict('');
                        }}
                        disabled={!selectedGovernorate}
                        className="w-full rounded-lg border border-[#E5D5BF] bg-white px-3 py-2 text-sm text-[#2D1B0E] transition focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20 disabled:opacity-50"
                      >
                        <option value="">اختر المنطقة</option>
                        {filteredDistricts.map((d) => (
                          <option key={d.pcode} value={d.pcode}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#6B4A2E]">
                        الناحية (اختياري)
                      </label>
                      <select
                        value={selectedSubdistrict}
                        onChange={(e) => setSelectedSubdistrict(e.target.value)}
                        disabled={!selectedDistrict}
                        className="w-full rounded-lg border border-[#E5D5BF] bg-white px-3 py-2 text-sm text-[#2D1B0E] transition focus:border-[#B87333] focus:outline-none focus:ring-2 focus:ring-[#B87333]/20 disabled:opacity-50"
                      >
                        <option value="">اختر الناحية</option>
                        {filteredSubdistricts.map((s) => (
                          <option key={s.pcode} value={s.pcode}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {errors.governorate && (
                    <p className="flex items-center gap-1 text-[11px] text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      {errors.governorate}
                    </p>
                  )}

                  <div className="h-[420px] overflow-hidden rounded-xl border border-[#E5D5BF] bg-[#FAF3E8]">
                    <MapView
                      filterPcode={mapFilter.pcode}
                      filterLevel={mapFilter.level}
                    />
                  </div>
                </motion.div>
              )}

              {/* Step 3: BOQ */}
              {!dataLoading && step === 3 && (
                <motion.div
                  key="s3"
                  initial={shouldReduceMotion ? false : { opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#2D1B0E]">
                        جدول الكميات والمواد (BOQ)
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#96754F]">
                        يمكنك تعديل سعر الوحدة لكل مادة
                      </p>
                    </div>
                    <div className="rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                      الإجمالي: ${formatMoney(totalBOQ)}
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-[#E5D5BF]">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-[#FAF3E8]">
                        <tr>
                          <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">
                            المادة
                          </th>
                          <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">
                            الكمية
                          </th>
                          <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">
                            الوحدة
                          </th>
                          <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">
                            سعر الوحدة
                          </th>
                          <th className="px-3 py-3 text-[11px] font-bold text-[#96754F]">
                            الإجمالي
                          </th>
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
                            <td className="px-3 py-2.5 text-xs text-[#96754F]">
                              {item.unit}
                            </td>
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
                                    <Check className="h-3 w-3" strokeWidth={3} />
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
                                  <Calculator className="h-3 w-3" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-[#FAF3E8]">
                        <tr>
                          <td colSpan={4} className="px-3 py-3 text-xs font-bold text-[#2D1B0E]">
                            الإجمالي الكلي
                          </td>
                          <td colSpan={2} className="px-3 py-3 text-sm font-extrabold text-[#6B3A1F] tabular-nums">
                            ${formatMoney(totalBOQ)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </motion.div>
              )}

              {/* Step 4: Review */}
              {!dataLoading && step === 4 && (
                <motion.div
                  key="s4"
                  initial={shouldReduceMotion ? false : { opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
                  {!hasCalculated ? (
                    <div className="rounded-2xl border border-dashed border-[#E5D5BF] bg-white p-8 text-center">
                      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white shadow-lg">
                        <Calculator className="h-6 w-6" />
                      </div>
                      <h3 className="text-base font-extrabold text-[#2D1B0E]">
                        حساب التكلفة التقديرية
                      </h3>
                      <p className="mt-1 text-xs text-[#96754F]">
                        احسب النطاق السعري بناءً على BOQ والمنطقة المحددة
                      </p>
                      <button
                        onClick={handleCalculate}
                        disabled={isCalculating}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:shadow-xl disabled:opacity-60"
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
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <ResultCard
                          icon={DollarSign}
                          label="التكلفة المتوقعة"
                          value={`$${formatMoney(totalBOQ)}`}
                          accent="#6B3A1F"
                          primary
                        />
                        <ResultCard
                          icon={ArrowLeftRight}
                          label="نطاق عدم اليقين"
                          value={`$${formatMoney(lowCost)} — $${formatMoney(highCost)}`}
                          accent="#B87333"
                          small
                        />
                        <ResultCard
                          icon={ShieldCheck}
                          label="نسبة التحقق"
                          value="62%"
                          accent="#6B7A4A"
                        />
                      </div>

                      <div className="rounded-xl border border-[#E5D5BF] bg-white p-4">
                        <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#2D1B0E]">
                          <Info className="h-3.5 w-3.5 text-[#B87333]" />
                          ملخص المشروع
                        </h4>
                        <dl className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
                          <div>
                            <dt className="text-[#96754F]">الاسم:</dt>
                            <dd className="font-bold text-[#2D1B0E]">{projectName}</dd>
                          </div>
                          <div>
                            <dt className="text-[#96754F]">القطاع:</dt>
                            <dd className="font-bold text-[#2D1B0E]">
                              {SECTOR_OPTIONS.find((s) => s.value === sector)?.label}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#96754F]">المنطقة:</dt>
                            <dd className="font-bold text-[#2D1B0E]">
                              {governorates.find((g) => g.pcode === selectedGovernorate)?.name}
                              {selectedDistrict && ` - ${districts.find((d) => d.pcode === selectedDistrict)?.name}`}
                              {selectedSubdistrict && ` - ${subdistricts.find((s) => s.pcode === selectedSubdistrict)?.name}`}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#96754F]">عدد مواد BOQ:</dt>
                            <dd className="font-bold text-[#2D1B0E]">{boqItems.length}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="flex items-start gap-2.5 rounded-xl border border-[#6B7A4A]/25 bg-[#6B7A4A]/10 p-3">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7A4A]" />
                        <p className="text-[11px] leading-5 text-[#6B7A4A]">
                          جاهز للإرسال — سيُوجَّه المشروع إلى المهندس المدني للمراجعة.
                        </p>
                      </div>
                    </>
                  )}

                  {errors.calculation && (
                    <p className="flex items-center gap-1 text-[11px] text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      {errors.calculation}
                    </p>
                  )}
                </motion.div>
              )}
            </div>

            {/* ================= FOOTER ================= */}
            <footer className="flex flex-wrap items-center gap-2 border-t border-[#E5D5BF] bg-white p-4 sm:p-5">
              <button
                onClick={onClose}
                className="rounded-lg border border-[#E5D5BF] bg-white px-3 py-2 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
              >
                إلغاء
              </button>
              <div className="flex-1" />
              {step > 1 && (
                <button
                  onClick={handleBack}
                  className="flex items-center gap-1 rounded-lg border border-[#E5D5BF] bg-white px-3 py-2 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                  السابق
                </button>
              )}
              {step < 4 ? (
                <button
                  onClick={handleNext}
                  className="flex items-center gap-1 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-xs font-bold text-white shadow transition hover:shadow-lg"
                >
                  التالي
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={!hasCalculated}
                  className="flex items-center gap-1 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-xs font-bold text-white shadow transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  إرسال للمهندس
                </button>
              )}
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ============================================================
   Result Card
   ============================================================ */
function ResultCard({
  icon: Icon,
  label,
  value,
  accent,
  primary,
  small,
}: {
  icon: typeof DollarSign;
  label: string;
  value: string;
  accent: string;
  primary?: boolean;
  small?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border bg-white p-3 shadow-sm ${
        primary ? 'border-[#B87333]' : 'border-[#E5D5BF]'
      }`}
    >
      <div className="mb-1.5 flex items-center gap-1.5">
        <span
          className="grid h-5 w-5 place-items-center rounded"
          style={{ backgroundColor: `${accent}15`, color: accent }}
        >
          <Icon className="h-3 w-3" />
        </span>
        <p className="text-[10px] font-bold text-[#96754F]">{label}</p>
      </div>
      <p
        className={`font-extrabold text-[#2D1B0E] ${
          small ? 'text-xs tabular-nums' : 'text-lg'
        }`}
      >
        {value}
      </p>
    </div>
  );
}