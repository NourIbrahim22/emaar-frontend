import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  FileImage,
  FileSearch,
  Globe,
  ImagePlus,
  MapPin,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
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
  onSelect: (file: File) => void;
  onClear: () => void;
}

const results = [
  { label: 'مدمر كلياً', count: 848, percent: 68, color: '#B85C4A', badge: 'مرتفعة' },
  { label: 'ضرر كبير', count: 274, percent: 22, color: '#C97B5A', badge: 'مرتفعة' },
  { label: 'ضرر متوسط', count: 75, percent: 6, color: '#8D6032', badge: 'متوسطة' },
  { label: 'سليم', count: 50, percent: 4, color: '#7A8B5A', badge: 'جيدة' },
];

const confidence = 87;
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

function ImageDropzone({ id, title, image, onSelect, onClear }: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onSelect(file);
  };

  return (
    <div
      className={`group relative min-h-44 overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${
        isDragging
          ? 'scale-[1.01] border-[#B5654A] bg-amber-50/80 shadow-lg shadow-amber-900/10'
          : 'border-[#F5EFE7] bg-[#FAF6F0] hover:border-[#B5654A] hover:bg-amber-50/50'
      }`}
      onDragEnter={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        const relatedTarget = event.relatedTarget;
        if (!(relatedTarget instanceof Node) || !event.currentTarget.contains(relatedTarget)) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={`اختر ${title}`}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onSelect(file);
          event.target.value = '';
        }}
      />

      {image ? (
        <div className="relative min-h-44">
          <img src={image.url} alt={title} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#3E2A20]/85 via-transparent to-black/10" />
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
            <div className="min-w-0">
              <p className="text-xs font-bold">{title}</p>
              <p className="mt-1 truncate text-[11px] text-white/75">{image.name} · {formatFileSize(image.size)}</p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-lg border border-white/25 bg-black/30 px-2.5 py-1.5 text-xs font-bold backdrop-blur transition hover:bg-black/50"
              >
                استبدال
              </button>
              <button
                type="button"
                onClick={onClear}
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
          onClick={() => inputRef.current?.click()}
          className="flex min-h-44 w-full flex-col items-center justify-center px-4 py-5 text-center outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B5654A]"
        >
          <span className={`mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#7B5B4A] shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-amber-100 group-hover:text-[#4F341F] ${isDragging ? 'animate-pulse bg-amber-100 text-[#4F341F]' : ''}`}>
            <UploadCloud className="h-6 w-6" />
          </span>
          <span className="text-sm font-bold text-[#4D5938]">{title}</span>
          <span className="mt-1 text-xs text-[#7B5B4A]">اسحب الصورة إلى هنا أو انقر للاختيار</span>
          <span className="mt-3 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#7B5B4A] shadow-sm">
            JPG · PNG · WEBP — حتى 20 م.ب
          </span>
        </button>
      )}
    </div>
  );
}

function ConfidenceRing({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  return (
    <div className="relative grid h-28 w-28 shrink-0 place-items-center" role="img" aria-label={`درجة الثقة ${value} بالمئة`}>
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r="42" fill="none" stroke="#F5EFE7" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="#B5654A"
          strokeWidth="8"
          strokeLinecap="round"
          pathLength="100"
          initial={{ strokeDasharray: '100 100', strokeDashoffset: 100 }}
          animate={{ strokeDashoffset: 100 - value }}
          transition={{ duration: reducedMotion ? 0 : 1.2, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-extrabold tracking-tight text-[#3E2A20]">{value}%</p>
        <p className="text-[10px] font-semibold text-[#7B5B4A]">ثقة النموذج</p>
      </div>
    </div>
  );
}

export default function DamageAnalysisPage({ userRole }: DamageAnalysisPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const [inputMode, setInputMode] = useState<'upload' | 'import'>('upload');
  const [beforeImage, setBeforeImage] = useState<UploadedImage | null>(null);
  const [afterImage, setAfterImage] = useState<UploadedImage | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('حلب - الجلوم');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [comparisonPosition, setComparisonPosition] = useState(50);
  const [showSendConfirmation, setShowSendConfirmation] = useState(false);
  const [teamSent, setTeamSent] = useState(false);

  useEffect(() => {
    if (!beforeImage) return undefined;
    return () => URL.revokeObjectURL(beforeImage.url);
  }, [beforeImage]);

  useEffect(() => {
    if (!afterImage) return undefined;
    return () => URL.revokeObjectURL(afterImage.url);
  }, [afterImage]);

  useEffect(() => {
    if (!isAnalyzing) return undefined;
    const interval = window.setInterval(() => {
      setProgress((current) => Math.min(current + 5, 92));
    }, 140);
    const timeout = window.setTimeout(() => {
      setProgress(100);
      setIsAnalyzing(false);
      setShowResults(true);
    }, 2600);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [isAnalyzing]);

  useEffect(() => {
    if (!showSendConfirmation) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowSendConfirmation(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSendConfirmation]);

  const handleFileSelect = (slot: 'before' | 'after', file: File) => {
    const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!acceptedTypes.includes(file.type)) {
      setUploadError('يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setUploadError('حجم الصورة يتجاوز الحد الأقصى البالغ 20 م.ب.');
      return;
    }

    setUploadError('');
    setShowResults(false);
    setTeamSent(false);
    const uploadedImage = { name: file.name, size: file.size, url: URL.createObjectURL(file) };
    if (slot === 'before') setBeforeImage(uploadedImage);
    else setAfterImage(uploadedImage);
  };

  const handleRunAnalysis = () => {
    if (isAnalyzing) return;
    if (inputMode === 'upload' && (!beforeImage || !afterImage)) {
      setUploadError('أضف صورتي قبل وبعد لبدء التحليل.');
      return;
    }
    setUploadError('');
    setProgress(0);
    setShowResults(false);
    setTeamSent(false);
    setIsAnalyzing(true);
  };

  const hasImages = Boolean(beforeImage || afterImage);
  const showPreview = hasImages || isAnalyzing || showResults;

  return (
    <MainLayout userRole={userRole}>
      <style>{`
        @keyframes damage-stripes {
          to { background-position: 32px 0; }
        }
        @keyframes damage-scan {
          0% { transform: translateY(-10%); opacity: 0; }
          10% { opacity: .8; }
          90% { opacity: .8; }
          100% { transform: translateY(110%); opacity: 0; }
        }
      `}</style>

      <motion.div
        dir="rtl"
        className="space-y-6 pb-8"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.header variants={itemVariants} className="relative overflow-hidden rounded-[26px] bg-gradient-to-l from-[#5C4033] via-[#3E2A20] to-[#4D5938] p-6 text-white shadow-xl shadow-[#3E2A20]/10 sm:p-8">
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B5654A]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                تحليل مكاني مدعوم بالذكاء الاصطناعي
              </div>
              <h1 className="dashboard-heading text-3xl font-extrabold tracking-tight sm:text-4xl">تحليل الأضرار</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                قارن الصور قبل وبعد، واستخرج مؤشرات أولية تساعد فرق التعافي على تحديد الأولويات.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-white/80 backdrop-blur">
              <ShieldCheck className="h-5 w-5 text-emerald-200" />
              <span>مراجعة بشرية قبل اعتماد النتائج</span>
            </div>
          </div>
        </motion.header>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(330px,0.82fr)_minmax(0,1.18fr)]">
          <motion.div variants={itemVariants} className="space-y-4">
            <div className="flex gap-2 rounded-2xl border border-[#F5EFE7] bg-white p-2 shadow-sm">
              <button
                type="button"
                onClick={() => setInputMode('upload')}
                aria-pressed={inputMode === 'upload'}
                className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition ${
                  inputMode === 'upload' ? 'bg-[#5C4033] text-white shadow-md shadow-[#5C4033]/15' : 'text-[#7B5B4A] hover:bg-[#FAF6F0]'
                }`}
              >
                <UploadCloud className="h-4 w-4" />
                رفع الصور
              </button>
              <button
                type="button"
                onClick={() => setInputMode('import')}
                aria-pressed={inputMode === 'import'}
                className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition ${
                  inputMode === 'import' ? 'bg-[#5C4033] text-white shadow-md shadow-[#5C4033]/15' : 'text-[#7B5B4A] hover:bg-[#FAF6F0]'
                }`}
              >
                <Globe className="h-4 w-4" />
                استيراد OSM
              </button>
            </div>

            <Card className="!rounded-[22px] !border-[#F5EFE7] !p-5 shadow-sm sm:!p-6">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#7B5B4A]">الخطوة الأولى</p>
                  <h2 className="mt-1 text-lg font-extrabold text-[#3E2A20]">
                    {inputMode === 'upload' ? 'أضف صور المقارنة' : 'اختر منطقة الاستيراد'}
                  </h2>
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FAF6F0] text-[#4D5938]">
                  {inputMode === 'upload' ? <FileImage className="h-5 w-5" /> : <MapPin className="h-5 w-5" />}
                </span>
              </div>

              {inputMode === 'upload' ? (
                <div className="space-y-3">
                  <ImageDropzone
                    id="damage-image-before"
                    title="صورة قبل الضرر"
                    image={beforeImage}
                    onSelect={(file) => handleFileSelect('before', file)}
                    onClear={() => {
                      setBeforeImage(null);
                      setShowResults(false);
                    }}
                  />
                  <ImageDropzone
                    id="damage-image-after"
                    title="صورة بعد الضرر"
                    image={afterImage}
                    onSelect={(file) => handleFileSelect('after', file)}
                    onClear={() => {
                      setAfterImage(null);
                      setShowResults(false);
                    }}
                  />
                  {uploadError && (
                    <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold leading-5 text-red-700">
                      {uploadError}
                    </p>
                  )}
                  <p className="text-[11px] leading-5 text-[#7B5B4A]">
                    للحصول على مقارنة أدق، استخدم صورتين للمنطقة نفسها وبمقياس ووضوح متقاربين.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <label htmlFor="osm-location" className="block text-xs font-bold text-[#4D5938]">المنطقة الجغرافية</label>
                  <div className="flex items-center gap-3 rounded-xl border border-[#F5EFE7] bg-[#FAF6F0] px-3">
                    <MapPin className="h-4 w-4 shrink-0 text-[#4F341F]" />
                    <select
                      id="osm-location"
                      value={selectedLocation}
                      onChange={(event) => setSelectedLocation(event.target.value)}
                      className="h-12 w-full bg-transparent text-sm font-semibold text-[#4D5938] outline-none"
                    >
                      <option>حلب - الجلوم</option>
                      <option>دمشق - القدم</option>
                      <option>حمص - الوعر</option>
                      <option>إدلب - مركز المدينة</option>
                    </select>
                  </div>
                  <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <p className="text-xs leading-5 text-amber-900">
                        استيراد بيانات OSM يعرض بصمات المباني والطرق فقط. يلزم توفر صور قبل وبعد لتقييم الأضرار بصرياً.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-4 border-t border-[#F5EFE7] pt-5">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-[#7B5B4A]">مصدر الصورة</span>
                    <select className="h-11 w-full rounded-xl border border-[#F5EFE7] bg-white px-3 text-xs font-semibold text-[#4D5938] outline-none transition focus:border-[#B5654A] focus:ring-2 focus:ring-amber-100">
                      <option>قمر صناعي</option>
                      <option>طائرة مسيّرة</option>
                      <option>بيانات جوية</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-[#7B5B4A]">دقة التحليل</span>
                    <select className="h-11 w-full rounded-xl border border-[#F5EFE7] bg-white px-3 text-xs font-semibold text-[#4D5938] outline-none transition focus:border-[#B5654A] focus:ring-2 focus:ring-amber-100">
                      <option>10 م — Sentinel-2</option>
                      <option>5 م</option>
                      <option>1 م</option>
                    </select>
                  </label>
                </div>

                <Button
                  type="button"
                  onClick={handleRunAnalysis}
                  disabled={isAnalyzing || (inputMode === 'upload' && (!beforeImage || !afterImage))}
                  className="group !min-h-12 !w-full !rounded-xl !bg-gradient-to-l !from-[#9D533E] !to-[#7D4032] !text-sm !font-extrabold !text-white !shadow-lg !shadow-amber-600/15 !transition-all hover:!-translate-y-0.5 hover:!shadow-xl hover:!shadow-amber-600/20 disabled:!translate-y-0 disabled:!opacity-55"
                >
                  {isAnalyzing ? (
                    <><RefreshCw className="h-4 w-4 animate-spin" /> جارٍ تحليل الصور...</>
                  ) : (
                    <><Play className="h-4 w-4 transition-transform group-hover:scale-110" /> {inputMode === 'upload' ? 'بدء تحليل الأضرار' : 'استيراد بيانات المنطقة'}</>
                  )}
                </Button>
                {inputMode === 'upload' && (!beforeImage || !afterImage) && (
                  <p className="text-center text-[11px] text-[#E5D9CC]">أضف صورة قبل وصورة بعد لتفعيل التحليل</p>
                )}
              </div>
            </Card>

            <div className="flex items-start gap-3 rounded-2xl border border-[#F5EFE7] bg-white/80 p-4 text-xs leading-5 text-[#7B5B4A]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4D5938]" />
              <p>النتائج إرشادية وتحتاج إلى تحقق ميداني قبل اتخاذ أي قرار أو اعتماد أي تقييم.</p>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="min-w-0 space-y-4">
            {!showPreview ? (
              <Card className="flex min-h-[410px] flex-col items-center justify-center !rounded-[24px] !border-[#F5EFE7] bg-gradient-to-br from-white to-[#FAF6F0] px-6 text-center">
                <div className="relative mb-5 grid h-20 w-20 place-items-center rounded-[26px] bg-[#F5EFE7] text-[#4D5938]">
                  <FileSearch className="h-9 w-9" />
                  <span className="absolute -bottom-1 -left-1 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-amber-100 text-amber-700">
                    <ImagePlus className="h-3.5 w-3.5" />
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-[#4D5938]">مساحة التحليل جاهزة</h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#7B5B4A]">
                  ارفع صورتين للمنطقة نفسها لعرض المقارنة التفاعلية والنتائج هنا.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#F5EFE7] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#7B5B4A]">
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#4F341F]" />
                  اسحب المقبض لمقارنة التغيّر
                </div>
              </Card>
            ) : (
              <>
                <Card className="overflow-hidden !rounded-[24px] !border-[#F5EFE7] !p-0 shadow-sm">
                  <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                    <div>
                      <p className="text-xs font-bold text-[#7B5B4A]">المعاينة المكانية</p>
                      <h2 className="mt-1 text-base font-extrabold text-[#3E2A20]">مقارنة قبل / بعد</h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] px-3 py-1.5 text-[10px] font-bold text-[#4D5938]">
                      <MapPin className="h-3 w-3" />
                      {inputMode === 'import' ? selectedLocation : 'مقارنة الصور'}
                    </span>
                  </div>

                  <div className="relative mx-4 mb-4 aspect-[16/9] overflow-hidden rounded-2xl bg-[#3E2A20] sm:mx-6 sm:mb-6">
                    <div className="absolute inset-0 bg-[linear-gradient(135deg,#4D5938,#7B5B4A_35%,#8D6032_36%,#3E2A20_62%,#3E2A20)]">
                      <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(28deg,transparent_44%,#C38D4C_45%,#C38D4C_47%,transparent_48%),linear-gradient(145deg,transparent_38%,#C38D4C_39%,#C38D4C_41%,transparent_42%),repeating-linear-gradient(0deg,transparent_0_22px,#3E2A20_23px_25px)]" />
                      <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(ellipse_at_25%_30%,#AE793D_0_8%,transparent_9%),radial-gradient(ellipse_at_66%_56%,#AE793D_0_10%,transparent_11%),radial-gradient(ellipse_at_44%_80%,#AE793D_0_7%,transparent_8%)]" />
                    </div>
                    {beforeImage && (
                      <img src={beforeImage.url} alt="صورة المنطقة قبل الضرر" className="absolute inset-0 h-full w-full object-cover" />
                    )}
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - comparisonPosition}% 0 0)` }}
                    >
                      {afterImage ? (
                        <img src={afterImage.url} alt="صورة المنطقة بعد الضرر" className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        <>
                          <div className="absolute inset-0 bg-[#512823]/20" />
                          <div className="absolute inset-0 opacity-70 [background-image:radial-gradient(ellipse_at_27%_36%,#9D533E_0_7%,transparent_8%),radial-gradient(ellipse_at_67%_57%,#AE793D_0_9%,transparent_10%),radial-gradient(ellipse_at_42%_77%,#9D533E_0_6%,transparent_7%)]" />
                        </>
                      )}
                    </div>

                    <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-between">
                      <span className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-[10px] font-bold text-white backdrop-blur">
                        بعد الضرر
                      </span>
                      <span className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-[10px] font-bold text-white backdrop-blur">
                        قبل الضرر
                      </span>
                    </div>

                    <div
                      className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.55)]"
                      style={{ left: `${comparisonPosition}%` }}
                    >
                      <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-[#9D533E] text-white shadow-lg">
                        <ArrowLeftRight className="h-4 w-4" />
                      </span>
                    </div>

                    {isAnalyzing && (
                      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden bg-emerald-900/10">
                        <motion.div
                          className="absolute inset-x-0 h-1 bg-gradient-to-l from-transparent via-cyan-200 to-transparent shadow-[0_0_22px_8px_rgba(103,232,249,0.32)]"
                          initial={{ top: '-5%' }}
                          animate={{ top: '105%' }}
                          transition={{ duration: shouldReduceMotion ? 0 : 1.6, ease: 'linear', repeat: Infinity }}
                        />
                        <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-lg border border-white/20 bg-black/45 px-3 py-2 text-[10px] font-bold text-white backdrop-blur">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300" />
                          جارٍ مسح الصورة
                        </div>
                      </div>
                    )}

                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={comparisonPosition}
                      onChange={(event) => setComparisonPosition(Number(event.target.value))}
                      aria-label="حرّك مقبض مقارنة صور قبل وبعد"
                      className="absolute inset-0 z-30 h-full w-full cursor-ew-resize opacity-0"
                      dir="ltr"
                    />
                  </div>

                  <div className="flex items-center justify-between px-5 pb-4 text-[10px] font-semibold text-[#7B5B4A] sm:px-6">
                    <span className="flex items-center gap-1.5"><ArrowLeftRight className="h-3.5 w-3.5 text-[#4F341F]" /> اسحب المقبض لمقارنة المشهد</span>
                    <span>{beforeImage && afterImage ? 'صور مرفوعة' : 'معاينة توضيحية'}</span>
                  </div>
                </Card>

                {isAnalyzing && (
                  <Card className="!rounded-[22px] !border-[#F5EFE7] !p-5 sm:!p-6">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-700">
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-[#4D5938]">تحليل التغيّرات العمرانية</p>
                          <p className="mt-0.5 text-[11px] text-[#7B5B4A]">استخراج المؤشرات ومقارنة البصمات</p>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold tabular-nums text-[#4D5938]">{progress}%</span>
                    </div>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-[#F5EFE7]"
                      role="progressbar"
                      aria-label="تقدم التحليل"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progress}
                    >
                      <motion.div
                        className="h-full rounded-full bg-[#B5654A]"
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                        style={{
                          backgroundImage: 'linear-gradient(45deg, rgb(255 255 255 / 18%) 25%, transparent 25%, transparent 50%, rgb(255 255 255 / 18%) 50%, rgb(255 255 255 / 18%) 75%, transparent 75%, transparent)',
                          backgroundSize: '24px 24px',
                          animation: shouldReduceMotion ? 'none' : 'damage-stripes 0.8s linear infinite',
                        }}
                      />
                    </div>
                  </Card>
                )}

                {showResults && (
                  <motion.div
                    className="space-y-4"
                    variants={pageVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <motion.div variants={itemVariants} className="rounded-2xl border border-[#F5EFE7] bg-white p-4 shadow-sm">
                        <p className="text-[11px] font-semibold text-[#7B5B4A]">المباني المكتشفة</p>
                        <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#3E2A20]">1,247</p>
                        <p className="mt-1 text-[10px] text-[#7B5B4A]">ضمن المنطقة المحددة</p>
                      </motion.div>
                      <motion.div variants={itemVariants} className="rounded-2xl border border-red-100 bg-gradient-to-br from-white to-red-50/70 p-4 shadow-sm">
                        <p className="text-[11px] font-semibold text-[#7B5B4A]">مبانٍ متضررة</p>
                        <p className="mt-2 text-2xl font-extrabold tracking-tight text-red-600">68%</p>
                        <p className="mt-1 text-[10px] text-red-500">تحتاج إلى مراجعة ميدانية</p>
                      </motion.div>
                      <motion.div variants={itemVariants} className="flex items-center justify-between gap-2 rounded-2xl border border-[#F5EFE7] bg-white p-3 shadow-sm sm:col-span-1">
                        <div>
                          <p className="text-[11px] font-semibold text-[#7B5B4A]">موثوقية التقدير</p>
                          <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                            ثقة مرتفعة
                          </span>
                        </div>
                        <ConfidenceRing value={confidence} reducedMotion={Boolean(shouldReduceMotion)} />
                      </motion.div>
                    </div>

                    <Card className="!rounded-[22px] !border-[#F5EFE7] !p-5 shadow-sm sm:!p-6">
                      <div className="mb-5 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-[#7B5B4A]">ملخص النتائج</p>
                          <h2 className="mt-1 text-base font-extrabold text-[#3E2A20]">تصنيف الأضرار المكتشفة</h2>
                        </div>
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">نتائج إرشادية</span>
                      </div>
                      <div className="space-y-4">
                        {results.map((result, index) => (
                          <motion.div key={result.label} variants={itemVariants}>
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: result.color }} />
                                <span className="text-xs font-bold text-[#4D5938]">{result.label}</span>
                                <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                  index < 2 ? 'bg-red-50 text-red-700' : index === 2 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                                }`}>
                                  ثقة {result.badge}
                                </span>
                              </div>
                              <span className="text-[11px] font-bold tabular-nums text-[#7B5B4A]">
                                {result.count.toLocaleString('ar-SY')} مبنى · {result.percent}٪
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-[#F5EFE7]">
                              <motion.div
                                className="h-full rounded-full"
                                style={{ backgroundColor: result.color }}
                                initial={{ width: 0 }}
                                animate={{ width: `${result.percent}%` }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.9, delay: shouldReduceMotion ? 0 : 0.12 * index, ease: 'easeOut' }}
                              />
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </Card>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setShowResults(false);
                          setProgress(0);
                        }}
                        className="!min-h-12 !flex-1 !rounded-xl !border !border-[#F5EFE7] !bg-white !text-[#4D5938] hover:!bg-[#FAF6F0]"
                      >
                        <RefreshCw className="h-4 w-4" />
                        إعادة التحليل
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setShowSendConfirmation(true)}
                        disabled={teamSent}
                        className="!min-h-12 !flex-1 !rounded-xl !bg-[#5C4033] !text-sm !font-extrabold !text-white hover:!bg-[#3E2A20]"
                      >
                        {teamSent ? <><Check className="h-4 w-4" /> تمت الإحالة للفريق</> : <><Send className="h-4 w-4" /> إرسال إلى الفريق الميداني</>}
                      </Button>
                    </div>
                    {teamSent && (
                      <p role="status" className="text-center text-xs font-semibold text-emerald-700">
                        تم تأكيد الإحالة في هذا العرض التجريبي.
                      </p>
                    )}
                  </motion.div>
                )}
              </>
            )}
          </motion.div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showSendConfirmation && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#3E2A20]/55 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setShowSendConfirmation(false);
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
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-[#9D533E]">
                  <Send className="h-5 w-5" />
                </div>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setShowSendConfirmation(false)}
                  aria-label="إغلاق نافذة التأكيد"
                  className="grid h-9 w-9 place-items-center rounded-xl text-[#7B5B4A] transition hover:bg-[#FAF6F0] hover:text-[#4D5938]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h2 id="send-team-title" className="text-xl font-extrabold text-[#3E2A20]">إحالة التقييم للفريق الميداني؟</h2>
              <p className="mt-2 text-sm leading-6 text-[#7B5B4A]">
                سيتم تجهيز ملخص النتائج ليُراجع ميدانياً. هل تريد متابعة الإحالة؟
              </p>
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-xs leading-5 text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                هذا العرض تجريبي؛ لن تُرسل مهمة إلى خادم أو جهاز فعلي.
              </div>
              <div className="mt-6 flex gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowSendConfirmation(false)}
                  className="!min-h-11 !flex-1 !rounded-xl !border !border-[#F5EFE7] !bg-white !text-[#4D5938]"
                >
                  إلغاء
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setShowSendConfirmation(false);
                    setTeamSent(true);
                  }}
                  className="!min-h-11 !flex-1 !rounded-xl !bg-[#5C4033] !text-white hover:!bg-[#3E2A20]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  تأكيد الإحالة
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
