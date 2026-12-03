import { useEffect, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AnimatePresence, MotionConfig, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring,
} from 'framer-motion';
import {
  Mail, Lock, Eye, EyeOff, ArrowLeft, Loader2, Satellite, MapPin, Calculator,
  HardHat, Landmark, Users, HeartHandshake, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import type { UserRole } from '../../../types/user.types';
import syriaMap from '../../../assets/syria-map.svg';


/* ===== مشهد الإعمار ===== */
const GRID = 5;
const TILE_W = 36;
const TILE_H = 20;
const ORIGIN = { x: 200, y: 112 };

// ارتفاع كل مبنى بعد الإعمار (0 = حديقة)
const HEIGHTS = [
  [62, 44, 78, 36, 52],
  [40, 92, 0, 58, 34],
  [74, 0, 108, 46, 66],
  [32, 56, 42, 0, 48],
  [50, 30, 64, 38, 26],
];

const point = (gx: number, gy: number, z = 0) =>
  `${ORIGIN.x + (gx - gy) * TILE_W} ${ORIGIN.y + (gx + gy) * TILE_H - z}`;

const face = (points: string[]) => `M ${points.join(' L ')} Z`;

function buildingPaths(gx: number, gy: number, [a, b, c, d]: number[]) {
  const x = gx + 0.12;
  const y = gy + 0.12;
  const s = 0.76;
  return {
    left: face([point(x, y + s), point(x + s, y + s), point(x + s, y + s, c), point(x, y + s, d)]),
    right: face([point(x + s, y + s), point(x + s, y), point(x + s, y, b), point(x + s, y + s, c)]),
    top: face([point(x, y, a), point(x + s, y, b), point(x + s, y + s, c), point(x, y + s, d)]),
  };
}

// قمم مكسّرة وغير متساوية لحالة الضرر
const damagedHeights = (h: number, seed: number) =>
  [0.45, 0.14, 0.3, 0.08].map((_, i, all) => Math.round(h * all[(i + seed) % 4]));

const CELLS = Array.from({ length: GRID * GRID }, (_, i) => ({
  gx: i % GRID,
  gy: Math.floor(i / GRID),
})).sort((p, q) => p.gx + p.gy - (q.gx + q.gy));

const STAGES = {
  damaged: { label: 'رصد الأضرار من الفضاء', color: '#E0714A' },
  rebuilt: { label: 'خطة الإعمار جاهزة', color: '#A9BC7E' },
};

function ReconstructionScene() {
  const reduce = useReducedMotion();
  const [rebuilt, setRebuilt] = useState(false);

  useEffect(() => {
    if (reduce) {
      setRebuilt(true);
      return;
    }
    const id = window.setTimeout(() => setRebuilt((v) => !v), rebuilt ? 5500 : 3200);
    return () => window.clearTimeout(id);
  }, [rebuilt, reduce]);

  const stage = rebuilt ? STAGES.rebuilt : STAGES.damaged;

  return (
    <div className="relative w-full max-w-xl mx-auto">
      <svg viewBox="0 0 400 340" className="w-full overflow-visible" aria-hidden="true">
        {/* مدار القمر الصناعي */}
        <ellipse cx="200" cy="150" rx="196" ry="70" fill="none" stroke="#E8D5B7" strokeOpacity="0.18" strokeDasharray="3 7" />
        {!reduce && (
          <circle r="4" fill="#F2B35E">
            <animateMotion dur="11s" repeatCount="indefinite" path="M 4 150 a 196 70 0 1 0 392 0 a 196 70 0 1 0 -392 0" />
          </circle>
        )}

        {/* قاعدة المدينة */}
        <path
          d={face([point(0, 0), point(GRID, 0), point(GRID, GRID), point(0, GRID)])}
          fill="#3A261C"
          stroke="#D97706"
          strokeOpacity="0.5"
        />

        {CELLS.map(({ gx, gy }) => {
          const h = HEIGHTS[gy][gx];
          const delay = rebuilt ? (gx + gy) * 0.14 : (8 - gx - gy) * 0.04;
          const transition = { type: 'spring' as const, stiffness: 90, damping: 13, delay };

          if (h === 0) {
            const park = buildingPaths(gx, gy, [3, 3, 3, 3]);
            return (
              <motion.path
                key={`${gx}-${gy}`}
                d={park.top}
                initial={false}
                animate={{ fill: rebuilt ? '#7A8B5A' : '#4A362A' }}
                transition={{ duration: 0.6, delay }}
              />
            );
          }

          const now = buildingPaths(gx, gy, rebuilt ? [h, h, h, h] : damagedHeights(h, gx * 3 + gy));
          const ghost = buildingPaths(gx, gy, [h, h, h, h]);
          const accent = (gx + gy) % 3 === 0;
          const colors = rebuilt
            ? accent
              ? ['#9C4524', '#C2622F', '#EE9A55']
              : ['#A98B68', '#D2B48C', '#F1E0C3']
            : ['#4B3A30', '#5E4A3D', '#7A6353'];

          return (
            <g key={`${gx}-${gy}`}>
              {(['left', 'right', 'top'] as const).map((side, i) => (
                <motion.path
                  key={side}
                  initial={false}
                  animate={{ d: now[side], fill: colors[i] }}
                  transition={{ d: transition, fill: { duration: 0.5, delay } }}
                  stroke="#2A1B14"
                  strokeWidth="0.6"
                />
              ))}
              {/* المخطط الهندسي للمبنى المقترح */}
              <motion.path
                d={ghost.top}
                fill="none"
                stroke="#F2B35E"
                strokeDasharray="2 3"
                initial={false}
                animate={{ opacity: rebuilt ? 0 : [0, 0.8, 0.35] }}
                transition={{ duration: 1.8, delay: 0.6 + (gx + gy) * 0.12 }}
              />
            </g>
          );
        })}

        {/* شعاع المسح */}
        {!reduce && (
          <motion.g
            animate={{ y: [0, 200, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect x="10" y="40" width="380" height="26" fill="url(#beam)" />
            <line x1="10" y1="66" x2="390" y2="66" stroke="#FFD08A" strokeWidth="1.2" />
          </motion.g>
        )}
        <defs>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F2B35E" stopOpacity="0" />
            <stop offset="1" stopColor="#F2B35E" stopOpacity="0.28" />
          </linearGradient>
        </defs>
      </svg>

      <div className="mt-4 flex justify-center h-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={stage.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-5 py-2 text-sm font-bold text-[#F6EFE4] backdrop-blur"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inset-0 animate-ping rounded-full opacity-75" style={{ background: stage.color }} />
              <span className="relative h-2.5 w-2.5 rounded-full" style={{ background: stage.color }} />
            </span>
            {stage.label}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ===== نموذج الدخول ===== */
const ROLES = [
  { value: 'engineer', label: 'مهندس مدني', short: 'مهندس', Icon: HardHat },
  { value: 'gov_employee', label: 'موظف حكومي', short: 'حكومي', Icon: Landmark },
  { value: 'field_team', label: 'فريق ميداني', short: 'ميداني', Icon: Users },
  { value: 'donor', label: 'جهة مانحة', short: 'مانح', Icon: HeartHandshake },
  { value: 'admin', label: 'مدير النظام (مراقب)', short: 'مدير', Icon: ShieldCheck },
] as const;

const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 120, damping: 16 } },
};

const inputClass =
  'peer block w-full rounded-xl border-2 border-[#E5D9CC] bg-white/70 py-3.5 pr-12 pl-12 text-right text-[#3E2A20] placeholder-[#B8A596] outline-none transition focus:border-[#C2622F] focus:bg-white focus:shadow-[0_8px_24px_-10px_rgba(194,98,47,0.45)]';

function Field({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <motion.label variants={item} className="block">
      <span className="mb-2 block text-sm font-bold text-[#3E2A20]">{label}</span>
      <span className="relative block">
        {children}
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[#A89080] transition peer-focus:text-[#C2622F]">
          {icon}
        </span>
      </span>
    </motion.label>
  );
}

function LoginForm() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('engineer');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    // مهلة قصيرة لإظهار حركة التحميل (تجريبية)
    window.setTimeout(() => {
      login(role);
      navigate('/dashboard');
    }, 900);
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial="hidden"
      animate="show"
      transition={{ staggerChildren: 0.09, delayChildren: 0.25 }}
      className="space-y-5"
    >
      <Field label="البريد الإلكتروني" icon={<Mail className="h-5 w-5" />}>
        <input
          type="email"
          dir="ltr"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          placeholder="example@domain.com"
          required
        />
      </Field>

      <div className="relative">
        <Field label="كلمة المرور" icon={<Lock className="h-5 w-5" />}>
          <input
            type={showPassword ? 'text' : 'password'}
            dir="ltr"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            placeholder="••••••••"
            required
          />
        </Field>
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          className="absolute bottom-0 left-0 flex h-[3.25rem] items-center px-4 text-[#A89080] hover:text-[#C2622F]"
        >
          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>

      <motion.fieldset variants={item}>
        <legend className="mb-2 text-sm font-bold text-[#3E2A20]">الدور الوظيفي (للتجربة)</legend>
        <div className="grid grid-cols-5 gap-2">
          {ROLES.map(({ value, label, short, Icon }) => {
            const active = role === value;
            return (
              <label key={value} title={label} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="role"
                  value={value}
                  aria-label={label}
                  checked={active}
                  onChange={() => setRole(value as UserRole)}
                  className="peer sr-only"
                />
                <motion.span
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.93 }}
                  className="relative flex flex-col items-center gap-1.5 rounded-xl border-2 border-[#E5D9CC] bg-white/60 py-3"
                >
                  {active && (
                    <motion.span
                      layoutId="role-highlight"
                      className="absolute -inset-0.5 rounded-xl bg-gradient-to-br from-[#C2622F] to-[#8A3B1E] shadow-lg"
                      transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                    />
                  )}
                  <Icon className={`relative h-5 w-5 ${active ? 'text-white' : 'text-[#8A7261]'}`} />
                  <span className={`relative text-[11px] font-bold ${active ? 'text-white' : 'text-[#6B5B4A]'}`}>
                    {short}
                  </span>
                </motion.span>
                <span className="pointer-events-none absolute -inset-1 rounded-2xl peer-focus-visible:ring-2 peer-focus-visible:ring-[#3E2A20]" />
              </label>
            );
          })}
        </div>
      </motion.fieldset>

      <motion.div variants={item} className="flex items-center justify-between text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-[#6B5B4A]">
          <input type="checkbox" className="h-4 w-4 accent-[#C2622F]" />
          تذكرني
        </label>
        <Link to="/forgot-password" className="font-bold text-[#C2622F] hover:text-[#8A3B1E]">
          نسيت كلمة المرور؟
        </Link>
      </motion.div>

      <motion.div variants={item}>
        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="group relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-l from-[#D97706] via-[#C2622F] to-[#8A3B1E] py-4 font-bold text-white shadow-[0_14px_30px_-12px_rgba(154,69,36,0.8)] focus-visible:ring-2 focus-visible:ring-[#3E2A20] focus-visible:ring-offset-2 disabled:cursor-wait"
        >
          <span className="absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-white/25 blur-md transition-all duration-700 group-hover:left-[120%]" />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={loading ? 'loading' : 'idle'}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="relative flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  جارٍ الدخول...
                </>
              ) : (
                <>
                  تسجيل الدخول
                  <ArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1.5" />
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </motion.div>
    </motion.form>
  );
}

/* ===== الصفحة ===== */
const FEATURES = [
  { Icon: Satellite, text: 'تحليل آلي لصور الأقمار الصناعية' },
  { Icon: MapPin, text: 'قاعدة بيانات مكانية موحدة' },
  { Icon: Calculator, text: 'محرك تكاليف ديناميكي' },
];

const HEADLINE = [['من', 'صورة', 'فضائية...'], ['إلى', 'خطة', 'إعمار']];

export default function LoginPage() {
  // ضوء دافئ يتبع المؤشر
  const x = useSpring(useMotionValue(300), { stiffness: 60, damping: 20 });
  const y = useSpring(useMotionValue(300), { stiffness: 60, damping: 20 });
  const glow = useMotionTemplate`radial-gradient(420px circle at ${x}px ${y}px, rgba(232,145,70,0.22), transparent 70%)`;

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - box.left);
    y.set(e.clientY - box.top);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="flex min-h-screen flex-col bg-[#F6EFE4] lg:flex-row">
        {/* لوحة المشهد */}
        <section
          onMouseMove={handleMove}
          className="relative hidden overflow-hidden bg-[radial-gradient(ellipse_at_top,#5A3626,#2A1B14_55%,#170E0A)] lg:flex lg:w-[56%] lg:flex-col lg:items-center lg:justify-center lg:px-12 lg:py-10"
        >
          <motion.img
            src={syriaMap}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-contain p-10 opacity-[0.07] invert"
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* شبكة إحداثيات */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(232,213,183,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(232,213,183,0.06)_1px,transparent_1px)] bg-[size:48px_48px]" />
          <motion.div className="pointer-events-none absolute inset-0" style={{ background: glow }} />

          <div className="relative z-10 w-full max-w-2xl text-center">
            <h2 className="text-4xl font-black leading-[1.35] text-[#F6EFE4] xl:text-5xl">
              {HEADLINE.map((line, i) => (
                <span key={i} className="block">
                  {line.map((word, j) => (
                    <motion.span
                      key={word}
                      initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{ duration: 0.7, delay: 0.2 + (i * 3 + j) * 0.14 }}
                      className={`mx-1.5 inline-block ${i === 1 ? 'text-[#F2A65A]' : ''}`}
                    >
                      {word}
                    </motion.span>
                  ))}
                </span>
              ))}
            </h2>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-[#CDBBA7]">
              منصة ذكية تدمج الذكاء الاصطناعي والبيانات المكانية لتحويل تقييم الأضرار إلى قرارات قابلة للتنفيذ
            </p>

            <div className="mt-4">
              <ReconstructionScene />
            </div>

            <ul className="mt-6 grid grid-cols-3 gap-3">
              {FEATURES.map(({ Icon, text }, i) => (
                <motion.li
                  key={text}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.1 + i * 0.15 }}
                  whileHover={{ y: -6 }}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-[#E8D5B7] backdrop-blur"
                >
                  <Icon className="h-6 w-6 text-[#F2A65A]" />
                  {text}
                </motion.li>
              ))}
            </ul>
          </div>
        </section>

        {/* لوحة النموذج */}
        <main className="relative flex flex-1 items-center justify-center overflow-hidden p-6 sm:p-10">
          <motion.div
            className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#D97706]/20 blur-3xl"
            animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-[#7A8B5A]/20 blur-3xl"
            animate={{ x: [0, -50, 0], y: [0, -40, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 90, damping: 15 }}
            className="relative w-full max-w-md"
          >
            <header className="mb-6 text-center">
              <h1 className="bg-gradient-to-l from-[#D97706] to-[#8A3B1E] bg-clip-text pb-2 text-5xl font-black text-transparent">
                إعمار
              </h1>
              <p className="text-sm text-[#6B5B4A]">منصة تخطيط إعادة الإعمار الذكية</p>
            </header>

            {/* إطار نحاسي متحرك */}
            <div className="relative overflow-hidden rounded-3xl p-[2px] shadow-[0_30px_60px_-30px_rgba(62,42,32,0.5)]">
              <motion.div
                className="absolute -inset-1/2 bg-[conic-gradient(from_0deg,#E5D9CC_0deg,#E5D9CC_250deg,#D97706_320deg,#8A3B1E_345deg,#E5D9CC_360deg)]"
                animate={{ rotate: 360 }}
                transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              />
              <div className="relative rounded-[22px] bg-[#FFFBF5] p-6 sm:p-8">
                <h2 className="text-2xl font-bold text-[#3E2A20]">مرحباً بعودتك</h2>
                <p className="mb-6 mt-1 text-sm text-[#6B5B4A]">سجّل الدخول للمتابعة إلى لوحة التحكم</p>
                <LoginForm />
                <p className="mt-6 text-center text-sm text-[#6B5B4A]">
                  ليس لديك حساب؟{' '}
                  <Link to="/register" className="font-bold text-[#C2622F] hover:text-[#8A3B1E]">
                    إنشاء حساب جديد
                  </Link>
                </p>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-[#8A7261]">
              جامعة الشام الخاصة — كلية الهندسة المعلوماتية
            </p>
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}