import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from 'framer-motion';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
  Satellite,
  MapPin,
  Calculator,
  HardHat,
  Landmark,
  Users,
  HeartHandshake,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { baseURL } from '../../../lib/api';
import syriaMap from '../../../assets/syria-map.svg';

/* ===== مشهد الإعمار ===== */
const GRID = 5;
const TILE_W = 36;
const TILE_H = 20;
const ORIGIN = { x: 200, y: 112 };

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
        <ellipse cx="200" cy="150" rx="196" ry="70" fill="none" stroke="#E8D5B7" strokeOpacity="0.18" strokeDasharray="3 7" />
        {!reduce && (
          <circle r="4" fill="#F2B35E">
            <animateMotion dur="11s" repeatCount="indefinite" path="M 4 150 a 196 70 0 1 0 392 0 a 196 70 0 1 0 -392 0" />
          </circle>
        )}

        <path
          d={face([point(0, 0), point(GRID, 0), point(GRID, GRID), point(0, GRID)])}
          fill="#402c21"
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
              ? ['#9c4a29', '#c47542', '#f2b173']
              : ['#a58768', '#d1ae88', '#f6dfc3']
            : ['#513a2d', '#70503d', '#94735b'];

          return (
            <g key={`${gx}-${gy}`}>
              {(['left', 'right', 'top'] as const).map((side, i) => (
                <motion.path
                  key={side}
                  initial={false}
                  animate={{ d: now[side], fill: colors[i] }}
                  transition={{ d: transition, fill: { duration: 0.5, delay } }}
                  stroke="#2c1c15"
                  strokeWidth="0.6"
                />
              ))}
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
const localHosts = ['localhost', '127.0.0.1', '[::1]'];
const demoPassword = import.meta.env.DEV &&
  localHosts.includes(window.location.hostname) &&
  localHosts.includes(new URL(baseURL, window.location.origin).hostname)
  ? import.meta.env.VITE_DEMO_PASSWORD
  : undefined;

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

export const inputClass =
  'peer block w-full rounded-xl border-2 border-[#d8c9bb] bg-white/70 py-3 pr-12 pl-12 text-right text-[#36271f] placeholder-[#78695e] outline-none transition focus:border-brand focus:bg-white focus:shadow-[0_8px_24px_-10px_rgba(150,80,45,0.45)]';

export function Field({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <motion.label variants={item} className="block">
      <span className="mb-2 block text-sm font-bold text-[#36271f]">{label}</span>
      <span className="relative block">
        {children}
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[#886c58] transition peer-focus:text-brand">
          {icon}
        </span>
      </span>
    </motion.label>
  );
}

function LoginForm() {
  const navigate = useNavigate();
  const { login, userRole } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userRole) {
      navigate('/dashboard', { replace: true });
    }
  }, [userRole, navigate]);

  const signIn = async (username: string, pass: string) => {
    if (loading) return;
    setLoading(true);
    try {
      await login(username, pass);
    } catch (error) {
      window.alert(String(error));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void signIn(email.trim(), password);
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial="hidden"
      animate="show"
      transition={{ staggerChildren: 0.09, delayChildren: 0.25 }}
      className="space-y-4"
    >
      <Field label="البريد الإلكتروني" icon={<Mail className="h-5 w-5" />}>
        <input
          type="text"
          dir="ltr"
          autoComplete="username"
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
          className="absolute bottom-0 left-0 flex h-12 items-center px-4 text-[#886c58] hover:text-brand"
        >
          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>

      <motion.div variants={item} className="flex items-center justify-between text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-[#705e52]">
          <input type="checkbox" className="h-4 w-4 accent-[#c47542]" />
          تذكرني
        </label>
        <Link to="/forgot-password" className="font-bold text-brand hover:text-[#70381f]">
          نسيت كلمة المرور؟
        </Link>
      </motion.div>

      <motion.div variants={item}>
        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="flex w-full items-center justify-center"
        >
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

      {demoPassword && (
        <motion.fieldset className="demo-accounts" variants={item} disabled={loading}>
          <legend className="mb-3 w-full text-center text-sm font-bold text-muted">دخول سريع بحساب تجريبي</legend>
          <div className="grid grid-cols-5 gap-2">
            {ROLES.map(({ value, label, short, Icon }) => (
              <motion.button
                key={value}
                type="button"
                title={label}
                aria-label={`دخول تجريبي بدور ${label}`}
                onClick={() => void signIn(`demo_${value}`, demoPassword)}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1 rounded-xl border border-line bg-canvas py-2.5 text-brand-deep hover:border-brand hover:bg-brand-soft"
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs font-bold">{short}</span>
              </motion.button>
            ))}
          </div>
        </motion.fieldset>
      )}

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

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="auth-page flex min-h-screen flex-col bg-canvas lg:flex-row">
        <section
          className="relative hidden overflow-hidden lg:flex lg:w-[52%] lg:flex-col lg:items-center lg:justify-center lg:px-12 lg:py-7"
        >
          <motion.img
            src={syriaMap}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-contain p-10 opacity-[0.07] invert"
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(232,213,183,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(232,213,183,0.06)_1px,transparent_1px)] bg-[size:48px_48px]" />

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
                      className={`mx-1.5 inline-block ${i === 1 ? 'text-[#ffd29c]' : ''}`}
                    >
                      {word}
                    </motion.span>
                  ))}
                </span>
              ))}
            </h2>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-[#f6e5d6]">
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
                  <Icon className="h-6 w-6 text-[#ffd29c]" />
                  {text}
                </motion.li>
              ))}
            </ul>
          </div>
        </section>

        <main className="relative flex flex-1 items-center justify-center overflow-hidden px-6 py-6 sm:px-10">
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 90, damping: 15 }}
            className="relative w-full max-w-md"
          >
            <header className="mb-4 text-center">
              <h1>
                إعمار
              </h1>
              <p className="text-sm text-[#705e52]">منصة تخطيط إعادة الإعمار الذكية</p>
            </header>

            <div className="auth-surface">{children}</div>

            <p className="mt-4 text-center text-xs text-[#705e52]">
              جامعة الشام الخاصة — كلية الهندسة المعلوماتية
            </p>
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
export default function LoginPage() {
  return (
    <AuthLayout>
      <h2 className="text-2xl font-bold text-[#36271f]">مرحباً بعودتك</h2>
      <p className="mb-4 mt-1 text-sm text-[#705e52]">سجّل الدخول للمتابعة إلى لوحة التحكم</p>
      <LoginForm />
      <p className="mt-4 text-center text-sm text-[#705e52]">
        ليس لديك حساب؟{' '}
        <Link to="/register" className="font-bold text-brand hover:text-[#70381f]">
          إنشاء حساب جديد
        </Link>
      </p>
    </AuthLayout>
  );
}
