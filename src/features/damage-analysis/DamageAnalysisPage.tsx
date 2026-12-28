import { useEffect, useEffectEvent, useMemo, useRef, useState, useCallback } from 'react';
import { OSMHistory, OSMImportModal } from './OSMImport';
import { baseURL } from '../../lib/api';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { notifyMapUpdate } from '../../lib/mapUpdates';
import { useAnalysis, download, jobLabels, reviewLabels, levelLabels } from './useAnalysis';
import { ReviewControls } from './AnalysisControls';
import type { DragEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Download,
  FileImage,
  FileSearch,
  Globe,
  ImagePlus,
  Layers,
  MapPin,
  Minus,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
  Zap,
  TrendingUp,
  History,
  Eye,
} from 'lucide-react';
import SendRegionReport from '../reports/SendRegionReport';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface DamageAnalysisPageProps {
  userRole: UserRole;
}

interface UploadedImage {
  name: string;
  url: string;
  size: number;
}

interface ImageDropzoneProps {
  id: string;
  title: string;
  image: UploadedImage | null;
  disabled: boolean;
  onSelect: (file: File) => void;
  onClear: () => void;
}

type ComparisonMode = 'swipe' | 'side-by-side' | 'overlay';

const damageClasses = [
  { key: 'destroyed', label: 'مدمر كلياً', color: '#B85C4A' },
  { key: 'major', label: 'ضرر كبير', color: '#C97B5A' },
  { key: 'minor', label: 'ضرر متوسط', color: '#8D6032' },
  { key: 'intact', label: 'سليم', color: '#7A8B5A' },
] as const;

function preview(path: string) {
  if (path.startsWith('satellite/')) return baseURL + '/media/' + path;
  return /^https?:\/\//i.test(path.trim()) ? path.trim() : null;
}

function percentage(value: string | number | null | undefined) {
  if (value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n <= 1 ? n * 100 : n))) : null;
}

const inputStyle = 'h-11 w-full rounded-xl border border-[#E5D5BF] bg-white px-3 text-xs font-semibold text-[#2D1B0E] outline-none transition focus:border-[#B87333] focus:ring-2 focus:ring-[#B87333]/20';


/* ============================================================
   Page variants
   ============================================================ */
const pageVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, staggerChildren: 0.08 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

function formatFileSize(size: number) {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} م.ب`
    : `${Math.max(1, Math.round(size / 1024))} ك.ب`;
}

/* ============================================================
   ImageDropzone
   ============================================================ */
function ImageDropzone({ id, title, image, disabled, onSelect, onClear }: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !disabled) onSelect(file);
  };

  return (
    <div
      className={`group relative min-h-44 overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${
        isDragging
          ? 'scale-[1.01] border-[#B87333] bg-[#E8B67A]/20 shadow-lg shadow-[#B87333]/20'
          : 'border-[#E5D5BF] bg-[#FAF3E8] hover:border-[#B87333] hover:bg-[#E8B67A]/10'
      }`}
      onDragEnter={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        const rt = e.relatedTarget;
        if (!(rt instanceof Node) || !e.currentTarget.contains(rt)) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <input
        disabled={disabled}
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={`اختر ${title}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onSelect(file);
          e.target.value = '';
        }}
      />

      {image ? (
        <div className="relative min-h-44">
          <img
            src={image.url}
            alt={title}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A0F0A]/85 via-transparent to-black/10" />
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
            <div className="min-w-0">
              <p className="text-xs font-bold">{title}</p>
              <p className="mt-1 truncate text-[11px] text-white/75">
                {image.name} · {formatFileSize(image.size)}
              </p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                disabled={disabled} onClick={() => inputRef.current?.click()}
                className="rounded-lg border border-white/25 bg-black/30 px-2.5 py-1.5 text-xs font-bold backdrop-blur transition hover:bg-black/50"
              >
                استبدال
              </button>
              <button
                type="button"
                disabled={disabled} onClick={onClear}
                aria-label={`إزالة ${title}`}
                className="grid h-8 w-8 place-items-center rounded-lg border border-white/25 bg-black/30 backdrop-blur transition hover:bg-red-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled} onClick={() => inputRef.current?.click()}
          className="flex min-h-44 w-full flex-col items-center justify-center px-4 py-5 text-center outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B87333]"
        >
          <span
            className={`mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#96754F] shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-[#E8B67A]/30 group-hover:text-[#6B3A1F] ${
              isDragging ? 'animate-pulse bg-[#E8B67A]/30 text-[#6B3A1F]' : ''
            }`}
          >
            <UploadCloud className="h-6 w-6" />
          </span>
          <span className="text-sm font-bold text-[#2D1B0E]">{title}</span>
          <span className="mt-1 text-xs text-[#6B4A2E]">
            اسحب الصورة إلى هنا أو انقر للاختيار
          </span>
          <span className="mt-3 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#96754F] shadow-sm">
            JPG · PNG · WEBP — حتى 20 م.ب
          </span>
        </button>
      )}
    </div>
  );
}

/* ============================================================
   ConfidenceRing
   ============================================================ */
function ConfidenceRing({
  value,
  reducedMotion,
}: {
  value: number;
  reducedMotion: boolean;
}) {
  return (
    <div
      className="relative grid h-28 w-28 shrink-0 place-items-center"
      role="img"
      aria-label={`درجة الثقة ${value} بالمئة`}
    >
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r="42" fill="none" stroke="#E5D5BF" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth="8"
          strokeLinecap="round"
          pathLength="100"
          initial={{ strokeDasharray: '100 100', strokeDashoffset: 100 }}
          animate={{ strokeDashoffset: 100 - value }}
          transition={{ duration: reducedMotion ? 0 : 1.2, ease: 'easeOut' }}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B87333" />
            <stop offset="100%" stopColor="#6B3A1F" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-extrabold tracking-tight text-[#2D1B0E]">
          {value}%
        </p>
        <p className="text-[10px] font-semibold text-[#96754F]">ثقة النموذج</p>
      </div>
    </div>
  );
}

/* ============================================================
   Before/After Slider (مخصص)
   ============================================================ */
function ComparisonSlider({
  beforeUrl,
  afterUrl,
}: {
  beforeUrl: string | null;
  afterUrl: string | null;
  fallbackBefore: boolean;
  reducedMotion: boolean;
}) {
  const [pos, setPos] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [zoom, setZoom] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  const clamp = (v: number) => Math.max(0, Math.min(100, v));

  const onMove = useCallback(
    (clientX: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      setPos(clamp((x / rect.width) * 100));
    },
    []
  );

  useEffect(() => {
    if (!dragging) return;
    const onMouseMove = (e: MouseEvent) => onMove(e.clientX);
    const onTouchMove = (e: TouchEvent) => onMove(e.touches[0].clientX);
    const onUp = () => setDragging(false);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchend', onUp);
    };
  }, [dragging, onMove]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="relative aspect-[16/9] cursor-ew-resize select-none overflow-hidden rounded-2xl bg-[#2D1B0E]"
        onMouseDown={(e) => {
          setDragging(true);
          onMove(e.clientX);
        }}
        onTouchStart={(e) => {
          setDragging(true);
          onMove(e.touches[0].clientX);
        }}
      >
        {/* Placeholder / before layer */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#4D5938] via-[#7B5B4A] to-[#3E2A20]">
          <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(28deg,transparent_44%,#C38D4C_45%,#C38D4C_47%,transparent_48%),linear-gradient(145deg,transparent_38%,#C38D4C_39%,#C38D4C_41%,transparent_42%),repeating-linear-gradient(0deg,transparent_0_22px,#3E2A20_23px_25px)]" />
        </div>

        {beforeUrl && (
          <img
            src={beforeUrl}
            alt="قبل الضرر"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ transform: `scale(${zoom})`, transition: 'transform 200ms' }}
          />
        )}

        {/* After layer (clipped) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          {afterUrl ? (
            <img
              src={afterUrl}
              alt="بعد الضرر"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover"
              style={{ transform: `scale(${zoom})`, transition: 'transform 200ms' }}
            />
          ) : (
            <>
              <div className="absolute inset-0 bg-[#512823]/30" />
              <div className="absolute inset-0 opacity-70 [background-image:radial-gradient(ellipse_at_27%_36%,#9D533E_0_7%,transparent_8%),radial-gradient(ellipse_at_67%_57%,#AE793D_0_9%,transparent_10%),radial-gradient(ellipse_at_42%_77%,#9D533E_0_6%,transparent_7%)]" />
            </>
          )}
        </div>

        {/* Labels */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-between">
          <span className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-[10px] font-bold text-white backdrop-blur">
            بعد الضرر
          </span>
          <span className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-[10px] font-bold text-white backdrop-blur">
            قبل الضرر
          </span>
        </div>

        {/* Divider */}
        <div
          className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.55)]"
          style={{ left: `${pos}%` }}
        >
          <button
            type="button"
            className="pointer-events-auto absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white shadow-lg"
            aria-label="اسحب للمقارنة"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Zoom controls */}
      <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1 rounded-lg border border-white/15 bg-black/45 p-1 backdrop-blur">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, z - 0.25))}
          disabled={zoom <= 1}
          className="grid h-6 w-6 place-items-center rounded text-white transition hover:bg-white/20 disabled:opacity-40"
          aria-label="تصغير"
        >
          <Minus className="h-3 w-3" />
        </button>
        <span className="min-w-[34px] text-center text-[10px] font-bold text-white tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
          disabled={zoom >= 3}
          className="grid h-6 w-6 place-items-center rounded text-white transition hover:bg-white/20 disabled:opacity-40"
          aria-label="تكبير"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   Main
   ============================================================ */
export default function DamageAnalysisPage({ userRole }: DamageAnalysisPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  const { user } = useAuth();
  const canImport = user?.role_name === 'engineer';
  const [revision, setRevision] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [importedCount, setImportedCount] = useState<number>();
  const [inputMode, setInputMode] = useState<'upload' | 'import'>('upload');
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('swipe');
  const analysis = useAnalysis();
  const { assets, regions, assetId, job, processing, result, busy,
    before, after } = analysis;
  const { path: beforePath, image: beforeImage } = before;
  const { path: afterPath, image: afterImage } = after;
  const uploadError = before.error || after.error;
  const uploading = before.uploading || after.uploading;
  const [selectedLocation, setSelectedLocation] = useState('');
  const [assetSearch, setAssetSearch] = useState('');
  const [assetLimit, setAssetLimit] = useState(100);
  const regionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const asset of assets) counts.set(asset.boundary, (counts.get(asset.boundary) ?? 0) + 1);
    for (const region of [...regions].sort((a, b) => (b.level ?? 0) - (a.level ?? 0))) {
      if (region.parent) counts.set(region.parent, (counts.get(region.parent) ?? 0) + (counts.get(region.id) ?? 0));
    }
    return counts;
  }, [assets, regions]);
  const regionalAssets = useMemo(() => {
    if (!selectedLocation) return assets;
    const ids = new Set([selectedLocation]);
    for (const region of [...regions].sort((a, b) => (a.level ?? 0) - (b.level ?? 0))) {
      if (region.parent && ids.has(region.parent)) ids.add(region.id);
    }
    return assets.filter(a => ids.has(a.boundary));
  }, [assets, regions, selectedLocation]);
  const matches = useMemo(() => {
    const query = assetSearch.trim().toLowerCase();
    return query ? regionalAssets.filter(a => a.label.toLowerCase().includes(query)) : regionalAssets;
  }, [regionalAssets, assetSearch]);
  const assetOptions = matches.slice(0, assetLimit);
  const selectedAsset = regionalAssets.find(a => a.id === assetId);
  if (selectedAsset && !assetOptions.includes(selectedAsset)) assetOptions.unshift(selectedAsset);
  const [showSendConfirmation, setShowSendConfirmation] = useState(false);
  const [teamMember, setTeamMember] = useState('');
  const [reason, setReason] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const teamSent = result?.status === 'field_verification';
  const isAnalyzing = job?.status === 'running';
  const showResults = Boolean(result);
  const choose = (id: string) => {
    if (busy) return;
    setReason('');
    setTeamMember('');
    setShowHistory(false);
    setAssetLimit(100);
    setAssetSearch('');
    if (id && !regionalAssets.some(a => a.id === id)) {
      setSelectedLocation(assets.find(a => a.id === id)?.boundary ?? '');
    }
    void analysis.selectAsset(id);
  };


  const [params] = useSearchParams();
  const requestedAsset = params.get('asset_id');
  const openedAsset = useRef<string | null>(null);
  const openRequestedAsset = useEffectEvent(choose);
  useEffect(() => {
    if (!requestedAsset) {
      openedAsset.current = null;
      return;
    }
    if (busy || openedAsset.current === requestedAsset || analysis.assetStatus !== 'ready') return;
    if (!assets.some(asset => asset.id === requestedAsset)) return;
    openedAsset.current = requestedAsset;
    openRequestedAsset(requestedAsset);
  }, [requestedAsset, assets, analysis.assetStatus, busy]);

  /* ---------- Esc ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSendConfirmation(false);
        setShowHistory(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleRunAnalysis = () => {
    if (inputMode === 'import') {
      setImportedCount(undefined);
      setImportOpen(true);
      return;
    }
    if (processing) void analysis.refreshStatus();
    else void analysis.run();
  };
  const handleExport = () => download(new Blob([JSON.stringify({ ...result, job }, null, 2)],
    { type: 'application/json' }), 'emaar-analysis-' + assetId + '.json');

  const beforeUrl = beforeImage?.url ?? preview(beforePath);
  const afterUrl = afterImage?.url ?? preview(afterPath);
  const showPreview = Boolean(beforeUrl || afterUrl || isAnalyzing || showResults);
  const confidence = percentage(result?.confidence);
  const spatial = percentage(result?.spatial_confidence);
  const severity = result?.damage_level;
  const verdict = severity ? levelLabels[severity] : '—';
  const status = result ? reviewLabels[result.status] : '—';
  const insights = [
    { icon: Zap, tone: 'text-[#B87333] bg-[#B87333]/10', title: 'درجة الضرر',
      body: [verdict, status, result?.verified ? 'تم التحقق' : 'غير متحقق',
        job && jobLabels[job.status]].filter(Boolean).join(' · ') },
    { icon: TrendingUp, tone: 'text-[#6B7A4A] bg-[#6B7A4A]/10', title: 'درجة الثقة المكانية',
      body: spatial == null ? '—' : spatial + '%' },
    { icon: AlertTriangle, tone: 'text-[#D97706] bg-amber-500/10', title: 'ملاحظات المهندس',
      body: result?.engineer_notes || '—' },
  ];
  const rows = damageClasses.map(row => {
    const probability = percentage(result?.probabilities?.[row.key]);
    const count = severity === row.key ? 1 : 0;
    return { ...row, count, percent: probability ?? (severity ? count * 100 : null),
      badge: probability == null ? '—' : probability + '%',
      delta: count ? verdict : '' };
  });
  const history = analysis.history.map(item => ({
    id: item.id, asset: item.asset,
    label: assets.find(a => a.id === item.asset)?.label ?? item.asset,
    date: item.created_at ? new Date(item.created_at).toLocaleString('ar-SY') : '—',
    verdict: jobLabels[item.status], color: item.status === 'completed' ? '#7A8B5A' :
      item.status === 'failed' ? '#B85C4A' : '#C97B5A',
  }));


  const assetPicker = (
    <>
      {regionalAssets.length > 100 && (
        <input type="search" className={inputStyle} placeholder="بحث برقم الأصل أو المساحة أو المنطقة"
          aria-label="بحث عن أصل مكاني" value={assetSearch} disabled={busy}
          onChange={e => { setAssetSearch(e.target.value); setAssetLimit(100); }} />
      )}
      <select id="analysis-asset" aria-label="الأصل المكاني" className={inputStyle}
        value={assetId} disabled={busy || !assetOptions.length} onChange={event => choose(event.target.value)}>
        <option value="">
          {analysis.assetStatus === 'loading' ? 'جارٍ تحميل الأصول المكانية...' :
            analysis.assetStatus === 'error' ? 'تعذّر تحميل الأصول المكانية' :
            !regionalAssets.length ? 'لا توجد أصول مكانية مسجلة في هذه المنطقة' :
            !matches.length ? 'لا توجد أصول مطابقة للبحث' : 'اختر الأصل المكاني'}
        </option>
        {assetOptions.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
      </select>
      {analysis.assetStatus === 'ready' && (
        <div role="status" className="flex flex-wrap justify-between gap-2 text-xs font-bold text-[#96754F]">
          <span>عدد الأصول {selectedLocation ? 'في المنطقة وتوابعها' : 'في كل المناطق'} · {regionalAssets.length.toLocaleString('ar-SY')}</span>
          {matches.length > assetLimit && (
            <button type="button" className="text-[#6B3A1F] underline" onClick={() => setAssetLimit(n => n + 100)}>
              عرض المزيد ({assetLimit} من {matches.length})
            </button>
          )}
        </div>
      )}
      {analysis.assetStatus === 'error' && (
        <Button type="button" variant="secondary" onClick={analysis.refreshAssets}>إعادة تحميل الأصول المكانية</Button>
      )}
    </>
  );
  return (
    <MainLayout userRole={userRole}>
      <motion.div
        dir="rtl"
        className="space-y-6 pb-8"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        {/* ============ HERO ============ */}
        <motion.header
          variants={itemVariants}
          className="page-banner"
        >
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 right-10 h-48 w-48 rounded-full bg-[#E8B67A]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#FAF3E8]">
                <Sparkles className="h-3.5 w-3.5 text-[#E8B67A]" />
                تحليل مكاني مدعوم بالذكاء الاصطناعي
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                تحليل الأضرار
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                قارن الصور قبل وبعد، واستخرج مؤشرات أولية تساعد فرق التعافي على تحديد الأولويات.
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-white/80 backdrop-blur">
                <ShieldCheck className="h-5 w-5 text-[#E8B67A]" />
                <span>مراجعة بشرية قبل اعتماد النتائج</span>
              </div>
              {userRole === 'engineer' && <SendRegionReport initialRegion={selectedLocation} />}
              <button
                onClick={() => setShowHistory((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <History className="h-3.5 w-3.5" />
                سجل التحليلات
              </button>
            </div>
          </div>
        </motion.header>

        {/* ============ HISTORY (collapsible) ============ */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <Card className="!rounded-[22px] !border-[#E5D5BF] !p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#2D1B0E]">
                    <History className="h-4 w-4 text-[#B87333]" />
                    سجل التحليلات الأخيرة
                  </h3>
                  <button
                    onClick={() => setShowHistory(false)}
                    className="grid h-6 w-6 place-items-center rounded-md text-[#96754F] hover:bg-[#FAF3E8]"
                    aria-label="إغلاق"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {history.map((h) => (
                    <button
                      key={h.id}
                      disabled={busy}
                      onClick={() => choose(h.asset)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] p-3 text-right transition hover:border-[#B87333] hover:bg-white"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#2D1B0E]">
                          {h.label}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#96754F]">
                          {h.date}
                        </p>
                      </div>
                      <div className="shrink-0 text-left">
                        <p
                          className="text-[10px] font-bold"
                          style={{ color: h.color }}
                        >
                          {h.verdict}
                        </p>
                        <p className="text-[10px] text-[#96754F]">{h.id.slice(0, 8)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(330px,0.82fr)_minmax(0,1.18fr)]">
          {/* ============ LEFT: Controls ============ */}
          <motion.div variants={itemVariants} className="space-y-4">
            {/* Mode toggle */}
            <div className="flex gap-2 rounded-2xl border border-[#E5D5BF] bg-white p-2 shadow-sm">
              <button
                type="button"
                onClick={() => setInputMode('upload')}
                aria-pressed={inputMode === 'upload'}
                className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition ${
                  inputMode === 'upload'
                    ? 'bg-gradient-to-l from-[#B87333] to-[#6B3A1F] text-white shadow-md'
                    : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                }`}
              >
                <UploadCloud className="h-4 w-4" />
                رفع الصور
              </button>
              {canImport && <button
                type="button"
                onClick={() => {
                  setInputMode('import');
                  setImportedCount(undefined);
                  setImportOpen(true);
                }}
                aria-pressed={inputMode === 'import'}
                className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition ${
                  inputMode === 'import'
                    ? 'bg-gradient-to-l from-[#B87333] to-[#6B3A1F] text-white shadow-md'
                    : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                }`}
              >
                <Globe className="h-4 w-4" />
                استيراد OSM
              </button>}
            </div>

            <Card className="!rounded-[22px] !border-[#E5D5BF] !p-5 shadow-sm sm:!p-6">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#96754F]">الخطوة الأولى</p>
                  <h2 className="mt-1 text-lg font-extrabold text-[#2D1B0E]">
                    {inputMode === 'upload'
                      ? 'أضف صور المقارنة'
                      : 'اختر منطقة الاستيراد'}
                  </h2>
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FAF3E8] text-[#6B3A1F]">
                  {inputMode === 'upload' ? (
                    <FileImage className="h-5 w-5" />
                  ) : (
                    <MapPin className="h-5 w-5" />
                  )}
                </span>
              </div>

              {inputMode === 'upload' ? (
                <div className="space-y-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-[#6B4A2E]">المنطقة الجغرافية</span>
                    <select id="analysis-boundary" className={inputStyle} value={selectedLocation}
                      disabled={busy} onChange={event => {
                        choose('');
                        setSelectedLocation(event.target.value);
                      }}>
                      <option value="">كل المناطق</option>
                      {regions.map(region => <option key={region.id} value={region.id}>
                        {region.governorate_district} · {region.p_code}{analysis.assetStatus === 'ready' && ' (' + (regionCounts.get(region.id) ?? 0) + ')'}
                      </option>)}
                    </select>
                  </label>
                  {assetPicker}
                  <p className="text-xs font-bold text-[#96754F]">تُرفع الصورتان تلقائياً عند اختيارهما، أو يمكنك إدخال مساري صورتين مخزنتين.</p>
                  <ImageDropzone
                    id="damage-before"
                    title="صورة قبل الضرر"
                    image={beforeImage}
                    disabled={busy || processing}
                    onSelect={before.select}
                    onClear={() => before.reset()}
                  />
                  <input id="before-path" dir="ltr" className={inputStyle} maxLength={500}
                    placeholder="مسار صورة قبل الضرر" aria-label="مسار صورة قبل الضرر"
                    value={beforePath} disabled={busy || processing || before.uploading}
                    onChange={e => before.reset(e.target.value)} />
                  {before.uploading && (
                    <p role="status" className="text-xs font-bold text-[#96754F]">جارٍ رفع صورة قبل الضرر...</p>
                  )}
                  <ImageDropzone
                    id="damage-after"
                    title="صورة بعد الضرر"
                    image={afterImage}
                    disabled={busy || processing}
                    onSelect={after.select}
                    onClear={() => after.reset()}
                  />
                  <input id="after-path" dir="ltr" className={inputStyle} maxLength={500}
                    placeholder="مسار صورة بعد الضرر" aria-label="مسار صورة بعد الضرر"
                    value={afterPath} disabled={busy || processing || after.uploading}
                    onChange={e => after.reset(e.target.value)} />
                  {after.uploading && (
                    <p role="status" className="text-xs font-bold text-[#96754F]">جارٍ رفع صورة بعد الضرر...</p>
                  )}
                  {(uploadError || analysis.error) && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold leading-5 text-red-700"
                    >
                      {uploadError || analysis.error}
                    </p>
                  )}
                  <p className="text-[11px] leading-5 text-[#6B4A2E]">
                    للحصول على مقارنة أدق، استخدم صورتين للمنطقة نفسها وبمقياس ووضوح متقاربين.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <label
                    htmlFor="osm-location"
                    className="block text-xs font-bold text-[#2D1B0E]"
                  >
                    المنطقة الجغرافية
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] px-3">
                    <MapPin className="h-4 w-4 shrink-0 text-[#6B3A1F]" />
                    <select
                      id="osm-location"
                      value={selectedLocation}
                      onChange={(e) => { choose(''); setSelectedLocation(e.target.value); }}
                      disabled={busy}
                      className="h-12 w-full bg-transparent text-sm font-semibold text-[#2D1B0E] outline-none"
                    >
                      <option value="">كل المناطق</option>
                      {!regions.length && <option disabled>لا توجد مناطق مسجلة</option>}
                      {regions.map(region => <option key={region.id} value={region.id}>{region.governorate_district} · {region.p_code}{analysis.assetStatus === 'ready' && ' (' + (regionCounts.get(region.id) ?? 0) + ')'}</option>)}
                    </select>
                  </div>
                  {assetPicker}
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <p className="text-xs leading-5 text-amber-900">
                        استيراد بيانات OSM يعرض بصمات المباني والطرق فقط. يلزم توفر صور قبل وبعد لتقييم الأضرار بصرياً.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-4 border-t border-[#E5D5BF] pt-5">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-[#6B4A2E]">
                      مصدر الصورة
                    </span>
                    <select className="h-11 w-full rounded-xl border border-[#E5D5BF] bg-white px-3 text-xs font-semibold text-[#2D1B0E] outline-none transition focus:border-[#B87333] focus:ring-2 focus:ring-[#B87333]/20">
                      <option>قمر صناعي</option>
                      <option>طائرة مسيّرة</option>
                      <option>بيانات جوية</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-[#6B4A2E]">
                      دقة التحليل
                    </span>
                    <select className="h-11 w-full rounded-xl border border-[#E5D5BF] bg-white px-3 text-xs font-semibold text-[#2D1B0E] outline-none transition focus:border-[#B87333] focus:ring-2 focus:ring-[#B87333]/20">
                      <option>10 م — Sentinel-2</option>
                      <option>5 م</option>
                      <option>1 م</option>
                    </select>
                  </label>
                </div>

                <Button
                  type="button"
                  onClick={handleRunAnalysis}
                  disabled={
                    inputMode === 'import' ? !canImport :
                      busy || !assetId || (!processing && (!beforePath.trim() || !afterPath.trim()))
                  }
                  className="group !min-h-12 !w-full !rounded-xl !bg-gradient-to-l !from-[#B87333] !to-[#6B3A1F] !text-sm !font-extrabold !text-white !shadow-lg !shadow-[#B87333]/20 !transition-all hover:!-translate-y-0.5 hover:!shadow-xl disabled:!translate-y-0 disabled:!opacity-55"
                >
                  {processing && inputMode === 'upload' ? (
                    <>
                      <RefreshCw className={busy ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} /> تحديث الحالة
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 transition-transform group-hover:scale-110" />{' '}
                      {inputMode === 'upload' ? 'بدء تحليل الأضرار' : 'استيراد بيانات المنطقة'}
                    </>
                  )}
                </Button>
                {inputMode === 'upload' && job && (
                  <p role="status" className="text-center text-xs font-semibold text-[#6B7A4A]">
                    {job.status === 'pending' ? 'تم إنشاء مهمة التحليل، بانتظار المعالجة' : jobLabels[job.status]}
                  </p>
                )}
                {inputMode === 'import' && importedCount !== undefined && (
                  <p role="status" className="text-center text-xs font-semibold text-[#6B7A4A]">
                    تم استيراد {importedCount} عنصراً
                  </p>
                )}
                {inputMode === 'upload' && processing && (
                  <p className="text-center text-[11px] text-[#96754F]">
                    توجد مهمة لهذا الأصل بانتظار انتهاء المعالجة. لا يمكن بدء تحليل آخر الآن.
                  </p>
                )}
                {inputMode === 'upload' && !processing && !uploading && (!assetId || !beforePath.trim() || !afterPath.trim()) && (
                  <p className="text-center text-[11px] text-[#96754F]">
                    {!assetId ? 'اختر الأصل المكاني لتفعيل التحليل' : 'أضف صورة قبل وصورة بعد لتفعيل التحليل'}
                  </p>
                )}
              </div>
            </Card>

            <div className="flex items-start gap-3 rounded-2xl border border-[#E5D5BF] bg-white/80 p-4 text-xs leading-5 text-[#6B4A2E]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7A4A]" />
              <p>النتائج إرشادية وتحتاج إلى تحقق ميداني قبل اتخاذ أي قرار أو اعتماد أي تقييم.</p>
            </div>
          </motion.div>

          {/* ============ RIGHT: Preview + Results ============ */}
          <motion.div variants={itemVariants} className="min-w-0 space-y-4">
            {!showPreview ? (
              <Card className="flex min-h-[410px] flex-col items-center justify-center !rounded-[24px] !border-[#E5D5BF] bg-gradient-to-br from-white to-[#FAF3E8] px-6 text-center">
                <div className="relative mb-5 grid h-20 w-20 place-items-center rounded-[26px] bg-[#FAF3E8] text-[#6B3A1F]">
                  <FileSearch className="h-9 w-9" />
                  <span className="absolute -bottom-1 -left-1 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-[#E8B67A]/50 text-[#6B3A1F]">
                    <ImagePlus className="h-3.5 w-3.5" />
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-[#2D1B0E]">
                  مساحة التحليل جاهزة
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#6B4A2E]">
                  ارفع صورتين للمنطقة نفسها لعرض المقارنة التفاعلية والنتائج هنا.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#E5D5BF] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#6B4A2E]">
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#B87333]" />
                  اسحب المقبض لمقارنة التغيّر
                </div>
              </Card>
            ) : (
              <>
                {/* Comparison mode toggle */}
                <div className="flex items-center gap-1 rounded-xl border border-[#E5D5BF] bg-white p-1 shadow-sm">
                  {[
                    { id: 'swipe', label: 'سحب', icon: ArrowLeftRight },
                    { id: 'side-by-side', label: 'جنباً لجنب', icon: Layers },
                    { id: 'overlay', label: 'تراكب', icon: Eye },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setComparisonMode(m.id as ComparisonMode)}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                        comparisonMode === m.id
                          ? 'bg-[#6B3A1F] text-white'
                          : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                      }`}
                    >
                      <m.icon className="h-3 w-3" />
                      {m.label}
                    </button>
                  ))}
                </div>

                <Card className="overflow-hidden !rounded-[24px] !border-[#E5D5BF] !p-0 shadow-sm">
                  <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                    <div>
                      <p className="text-xs font-bold text-[#96754F]">
                        المعاينة المكانية
                      </p>
                      <h2 className="mt-1 text-base font-extrabold text-[#2D1B0E]">
                        مقارنة قبل / بعد
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF3E8] px-3 py-1.5 text-[10px] font-bold text-[#6B3A1F]">
                      <MapPin className="h-3 w-3" />
                      {inputMode === 'import' ? regions.find(r => r.id === selectedLocation)?.governorate_district : 'مقارنة الصور'}
                    </span>
                  </div>

                  <div className="relative mx-4 mb-4 sm:mx-6 sm:mb-6">
                    {comparisonMode === 'swipe' && (
                      <ComparisonSlider
                        beforeUrl={beforeUrl}
                        afterUrl={afterUrl}
                        fallbackBefore={!beforeUrl}
                        reducedMotion={shouldReduceMotion}
                      />
                    )}
                    {comparisonMode === 'side-by-side' && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#2D1B0E]">
                          {beforeUrl ? (
                            <img
                              src={beforeUrl}
                              alt="قبل"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="grid h-full place-items-center text-[10px] text-white/60">
                              لا توجد صورة
                            </div>
                          )}
                          <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            قبل
                          </span>
                        </div>
                        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#2D1B0E]">
                          {afterUrl ? (
                            <img
                              src={afterUrl}
                              alt="بعد"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="grid h-full place-items-center text-[10px] text-white/60">
                              لا توجد صورة
                            </div>
                          )}
                          <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            بعد
                          </span>
                        </div>
                      </div>
                    )}
                    {comparisonMode === 'overlay' && (
                      <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-[#2D1B0E]">
                        {beforeUrl && (
                          <img
                            src={beforeUrl}
                            alt="قبل"
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        )}
                        {afterUrl && (
                          <img
                            src={afterUrl}
                            alt="بعد"
                            className="absolute inset-0 h-full w-full object-cover opacity-55 mix-blend-screen"
                          />
                        )}
                        <span className="absolute right-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          تراكب
                        </span>
                      </div>
                    )}

                    {/* Analyzing overlay */}
                    {isAnalyzing && (
                      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-xl bg-[#1A0F0A]/20">
                        <motion.div
                          className="absolute inset-x-0 h-1 bg-gradient-to-l from-transparent via-[#E8B67A] to-transparent shadow-[0_0_22px_8px_rgba(232,182,122,0.5)]"
                          initial={{ top: '-5%' }}
                          animate={{ top: '105%' }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 1.6,
                            ease: 'linear',
                            repeat: Infinity,
                          }}
                        />
                        <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-lg border border-white/20 bg-black/45 px-3 py-2 text-[10px] font-bold text-white backdrop-blur">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E8B67A]" />
                          جارٍ مسح الصورة
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between px-5 pb-4 text-[10px] font-semibold text-[#96754F] sm:px-6">
                    <span className="flex items-center gap-1.5">
                      <ArrowLeftRight className="h-3.5 w-3.5 text-[#B87333]" />
                      اسحب المقبض لمقارنة المشهد
                    </span>
                    <span>
                      {beforeImage && afterImage ? 'صور مرفوعة' : 'معاينة توضيحية'}
                    </span>
                  </div>
                </Card>

                {/* Progress */}
                {isAnalyzing && (
                  <Card className="!rounded-[22px] !border-[#E5D5BF] !p-5 sm:!p-6">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-700">
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-[#2D1B0E]">
                            تحليل التغيّرات العمرانية
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#96754F]">
                            استخراج المؤشرات ومقارنة البصمات
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold tabular-nums text-[#6B3A1F]">
                        قيد المعالجة
                      </span>
                    </div>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-[#E5D5BF]"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="قيد المعالجة"
                    >
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-l from-[#B87333] to-[#6B3A1F]"
                        animate={{ width: '100%', opacity: shouldReduceMotion ? 1 : [0.35, 1, 0.35] }}
                        transition={{ duration: 1.6, repeat: shouldReduceMotion ? 0 : Infinity }}
                      />
                    </div>
                  </Card>
                )}

                {/* Results */}
                {showResults && result && (
                  <motion.div
                    className="space-y-4"
                    variants={pageVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    {/* KPI cards */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <motion.div
                        variants={itemVariants}
                        className="rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm"
                      >
                        <p className="text-[11px] font-semibold text-[#96754F]">
                          المباني المكتشفة
                        </p>
                        <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#2D1B0E]">
                          {severity ? 1 : '—'}
                        </p>
                        <p className="mt-1 text-[10px] text-[#96754F]">
                          ضمن المنطقة المحددة
                        </p>
                      </motion.div>
                      <motion.div
                        variants={itemVariants}
                        className="rounded-2xl border border-red-200 bg-gradient-to-br from-white to-red-50/70 p-4 shadow-sm"
                      >
                        <p className="text-[11px] font-semibold text-[#96754F]">
                          مبانٍ متضررة
                        </p>
                        <p className="mt-2 text-2xl font-extrabold tracking-tight text-red-600">
                          {severity ? (severity === 'intact' ? 0 : 1) : '—'}
                        </p>
                        <p className="mt-1 text-[10px] text-red-500">
                          تحتاج إلى مراجعة ميدانية
                        </p>
                      </motion.div>
                      <motion.div
                        variants={itemVariants}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5D5BF] bg-white p-3 shadow-sm"
                      >
                        <div>
                          <p className="text-[11px] font-semibold text-[#96754F]">
                            موثوقية التقدير
                          </p>
                          <span className="mt-2 inline-flex rounded-full bg-[#6B7A4A]/10 px-2.5 py-1 text-[10px] font-bold text-[#6B7A4A]">
                            {confidence == null ? '—' : confidence >= 80 ? 'ثقة مرتفعة' : confidence >= 50 ? 'ثقة متوسطة' : 'ثقة منخفضة'}
                          </span>
                        </div>
                        {confidence != null && <ConfidenceRing
                          value={confidence}
                          reducedMotion={shouldReduceMotion}
                        />}
                      </motion.div>
                    </div>

                    {/* AI Insights */}
                    <Card className="!rounded-[22px] !border-[#E5D5BF] !p-5 shadow-sm sm:!p-6">
                      <div className="mb-4 flex items-center gap-2">
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white">
                          <Sparkles className="h-3.5 w-3.5" />
                        </span>
                        <h2 className="text-base font-extrabold text-[#2D1B0E]">
                          رؤى الذكاء الاصطناعي
                        </h2>
                      </div>
                      <div className="space-y-2.5">
                        <p className="text-xs font-bold text-[#96754F]" dir="auto" style={{ overflowWrap: 'anywhere' }}>
                          قبل · {result.before_image_path || '—'}<br />بعد · {result.after_image_path || '—'}
                        </p>
                        {processing && job && severity && <p role="status">درجة الضرر المعروضة مسجلة سابقاً. التحليل الجديد {jobLabels[job.status]}.</p>}
                        {insights.map((insight, i) => {
                          const Icon = insight.icon;
                          return (
                            <motion.div
                              key={i}
                              variants={itemVariants}
                              className="flex gap-3 rounded-xl border border-[#E5D5BF] bg-[#FAF3E8]/60 p-3 transition hover:border-[#B87333]/40"
                            >
                              <div
                                className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${insight.tone}`}
                              >
                                <Icon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-[#2D1B0E]">
                                  {insight.title}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-5 text-[#6B4A2E]">
                                  {insight.body}
                                </p>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </Card>

                    {/* Damage classification */}
                    <Card className="!rounded-[22px] !border-[#E5D5BF] !p-5 shadow-sm sm:!p-6">
                      <div className="mb-5 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-[#96754F]">
                            ملخص النتائج
                          </p>
                          <h2 className="mt-1 text-base font-extrabold text-[#2D1B0E]">
                            تصنيف الأضرار المكتشفة
                          </h2>
                        </div>
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                          نتائج إرشادية
                        </span>
                      </div>
                      <div className="space-y-4">
                        {rows.map((r, i) => (
                          <motion.div key={r.label} variants={itemVariants}>
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: r.color }}
                                />
                                <span className="text-xs font-bold text-[#2D1B0E]">
                                  {r.label}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                    i < 2
                                      ? 'bg-red-50 text-red-700'
                                      : i === 2
                                      ? 'bg-amber-50 text-amber-800'
                                      : 'bg-[#6B7A4A]/10 text-[#6B7A4A]'
                                  }`}
                                >
                                  ثقة {r.badge}
                                </span>
                                <span className="rounded-full bg-[#FAF3E8] px-1.5 py-0.5 text-[9px] font-bold text-[#96754F]">
                                  {r.delta}
                                </span>
                              </div>
                              <span className="text-[11px] font-bold tabular-nums text-[#6B4A2E]">
                                {r.count.toLocaleString('ar-SY')} مبنى · {r.percent == null ? '—' : r.percent + '٪'}
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-[#E5D5BF]">
                              <motion.div
                                className="h-full rounded-full"
                                style={{ backgroundColor: r.color }}
                                initial={{ width: 0 }}
                                animate={{ width: `${r.percent ?? 0}%` }}
                                transition={{
                                  duration: shouldReduceMotion ? 0 : 0.9,
                                  delay: shouldReduceMotion ? 0 : 0.12 * i,
                                  ease: 'easeOut',
                                }}
                              />
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </Card>

                    {!processing && result?.estimated_cost?.total_cost != null && (
                      <Card className="!rounded-[22px] !border-[#E5D5BF] !p-5 shadow-sm sm:!p-6">
                        <h2 className="text-base font-extrabold text-[#2D1B0E]">التكلفة التقديرية</h2>
                        <p className="mt-2 text-2xl font-extrabold text-[#2D1B0E]">
                          {result.estimated_cost.total_cost.toLocaleString('ar-SY')} {result.estimated_cost.currency}
                        </p>
                      </Card>
                    )}
                    <ReviewControls key={assetId} analysis={analysis} />
                    {/* Actions */}
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={handleExport}
                        className="!min-h-12 !flex-1 !rounded-xl !border !border-[#E5D5BF] !bg-white !text-[#6B4A2E] hover:!bg-[#FAF3E8]"
                      >
                        <Download className="h-4 w-4" />
                        تصدير JSON
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => void analysis.run()}
                        disabled={processing || busy || !beforePath.trim() || !afterPath.trim()}
                        className="!min-h-12 !flex-1 !rounded-xl !border !border-[#E5D5BF] !bg-white !text-[#6B4A2E] hover:!bg-[#FAF3E8]"
                      >
                        <RefreshCw className="h-4 w-4" />
                        إعادة التحليل
                      </Button>
                      {userRole === 'engineer' && <Button
                        type="button"
                        onClick={() => setShowSendConfirmation(true)}
                        disabled={teamSent || busy}
                        className="!min-h-12 !flex-1 !rounded-xl !bg-gradient-to-l !from-[#B87333] !to-[#6B3A1F] !text-sm !font-extrabold !text-white hover:!-translate-y-0.5 hover:!shadow-lg"
                      >
                        {teamSent ? (
                          <>
                            <Check className="h-4 w-4" /> تمت الإحالة للفريق
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4" /> إرسال للتحقق الميداني
                          </>
                        )}
                      </Button>}
                    </div>
                    {teamSent && (
                      <p
                        role="status"
                        className="text-center text-xs font-semibold text-[#6B7A4A]"
                      >
                        تم إرسال المهمة للفريق الميداني
                      </p>
                    )}
                  </motion.div>
                )}
              </>
            )}
          </motion.div>
        </div>
        {canImport && inputMode === 'import' && <OSMHistory revision={revision} />}
      </motion.div>

      {importOpen && canImport && (
        <OSMImportModal initialRegion={selectedLocation} onClose={() => setImportOpen(false)}
          onFailure={() => setRevision(n => n + 1)}
          onSuccess={entry => {
            setRevision(n => n + 1);
            setImportedCount(entry.features_added_count);
            if (entry.p_code && entry.p_code !== selectedLocation) {
              choose('');
              setSelectedLocation(entry.p_code);
            }
            if (entry.bbox) notifyMapUpdate(user.id, entry.bbox);
            setImportOpen(false);
            analysis.refreshAssets();
          }} />
      )}

      {/* ============ Send confirmation modal ============ */}
      <AnimatePresence>
        {showSendConfirmation && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A0F0A]/60 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setShowSendConfirmation(false);
            }}
          >
            <motion.div
              dir="rtl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="send-team-title"
              className="w-full max-w-md rounded-[26px] border border-white/70 bg-white p-6 shadow-2xl shadow-black/20 sm:p-7"
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#6B7A4A]/10 text-[#6B7A4A]">
                  <Send className="h-5 w-5" />
                </div>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setShowSendConfirmation(false)}
                  aria-label="إغلاق"
                  className="grid h-9 w-9 place-items-center rounded-xl text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h2
                id="send-team-title"
                className="text-xl font-extrabold text-[#2D1B0E]"
              >
                إحالة التقييم للفريق الميداني؟
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#6B4A2E]">
                {processing || !result?.damage_level
                  ? 'نتيجة التحليل غير جاهزة بعد. يمكنك إرسال الأصل للفريق للتحقق من الضرر ميدانياً.'
                  : 'سيتم تجهيز ملخص النتائج ليُراجع ميدانياً. هل تريد متابعة الإحالة؟'}
              </p>
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-5 text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-3">
                  <select className={inputStyle} aria-label="الفريق الميداني" value={teamMember}
                    onChange={e => setTeamMember(e.target.value)}>
                    <option value="">الفريق الميداني</option>
                    {analysis.team.map(user => <option key={user.id} value={user.id}>{user.username}</option>)}
                  </select>
                  <input className={inputStyle} placeholder="سبب التحقق أو التحذير الأمني" aria-label="سبب الإحالة"
                    value={reason} onChange={e => setReason(e.target.value)} />
                  {(!teamMember || !reason.trim()) && (
                    <p>اختر الفريق الميداني وأدخل سبب التحقق لتفعيل الإرسال.</p>
                  )}
                  {analysis.error && <p role="alert">{analysis.error}</p>}
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowSendConfirmation(false)}
                  className="!min-h-11 !flex-1 !rounded-xl !border !border-[#E5D5BF] !bg-white !text-[#6B4A2E]"
                >
                  إلغاء
                </Button>
                <Button
                  type="button"
                  disabled={busy || !teamMember || !reason.trim()}
                  onClick={async () => {
                    if (await analysis.review('send-to-field', { reason, assigned_user: teamMember })) {
                      setShowSendConfirmation(false);
                    }
                  }}
                  className="!min-h-11 !flex-1 !rounded-xl !bg-gradient-to-l !from-[#B87333] !to-[#6B3A1F] !text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  إرسال
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}