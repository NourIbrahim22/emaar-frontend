import { useState, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Lock,
  User,
  Building2,
  UserPlus,
  Eye,
  EyeOff,
  Check,
  X,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import type { UserRole } from '../types/user.types';
import { register } from '../lib/api';

/* ============================================================
   Types
   ============================================================ */
interface FormData {
  fullName: string;
  email: string;
  organization: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  acceptTerms: boolean;
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  acceptTerms?: string;
}

const ROLE_OPTIONS: { value: UserRole; label: string; hint: string }[] = [
  { value: 'engineer', label: 'مهندس مدني', hint: 'تقييم الأضرار والتحليل' },
  { value: 'gov_employee', label: 'موظف حكومي', hint: 'إدارة المشاريع والتقارير' },
  { value: 'field_team', label: 'فريق ميداني', hint: 'المهام الميدانية' },
  { value: 'donor', label: 'جهة مانحة', hint: 'الشفافية والمتابعة' },
  { value: 'admin', label: 'مدير النظام', hint: 'الإشراف والتدقيق' },
];

/* ============================================================
   Validation helpers
   ============================================================ */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(fd: FormData): FieldErrors {
  const errors: FieldErrors = {};

  if (!fd.fullName.trim()) errors.fullName = 'الاسم الكامل مطلوب';
  else if (fd.fullName.trim().length < 3)
    errors.fullName = 'الاسم قصير جداً (3 أحرف على الأقل)';

  if (!fd.email.trim()) errors.email = 'البريد الإلكتروني مطلوب';
  else if (!EMAIL_RE.test(fd.email.trim())) errors.email = 'بريد إلكتروني غير صالح';

  if (!fd.password) errors.password = 'كلمة المرور مطلوبة';
  else if (Array.from(fd.password.trim()).length < 8)
    errors.password = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل';

  if (!fd.confirmPassword) errors.confirmPassword = 'تأكيد كلمة المرور مطلوب';
  else if (fd.password !== fd.confirmPassword)
    errors.confirmPassword = 'كلمتا المرور غير متطابقتين';

  if (!fd.acceptTerms) errors.acceptTerms = 'يجب الموافقة على الشروط';

  return errors;
}

/* ---------- Password strength ---------- */
interface Strength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  color: string;
  checks: { label: string; ok: boolean }[];
}

function getStrength(pwd: string): Strength {
  const checks = [
    { label: '8 أحرف على الأقل', ok: pwd.length >= 8 },
    { label: 'حرف كبير (A-Z)', ok: /[A-Z]/.test(pwd) },
    { label: 'رقم (0-9)', ok: /\d/.test(pwd) },
    { label: 'رمز خاص (!@#$)', ok: /[^A-Za-z0-9]/.test(pwd) },
  ];
  const okCount = checks.filter((c) => c.ok).length;

  const map: Record<number, { label: string; color: string; score: Strength['score'] }> = {
    0: { label: 'ضعيفة جداً', color: '#B91C1C', score: 0 },
    1: { label: 'ضعيفة', color: '#DC2626', score: 1 },
    2: { label: 'متوسطة', color: '#D2691E', score: 2 },
    3: { label: 'جيدة', color: '#B87333', score: 3 },
    4: { label: 'قوية', color: '#6B7A4A', score: 4 },
  };

  return { ...map[okCount], checks };
}

/* ============================================================
   Main
   ============================================================ */
export default function RegisterForm() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<FormData>({
    fullName: '',
    email: '',
    organization: '',
    password: '',
    confirmPassword: '',
    role: 'engineer',
    acceptTerms: false,
  });

  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);

  const strength = useMemo(() => getStrength(formData.password), [formData.password]);

  const update = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setSubmitError(null);
    setFormData((fd) => ({ ...fd, [key]: value }));
    if (touched[key]) {
      const newErrors = validate({ ...formData, [key]: value });
      setErrors((e) => ({ ...e, [key]: newErrors[key as keyof FieldErrors] }));
    }
  };

  const onBlur = (key: keyof FieldErrors) => {
    setTouched((t) => ({ ...t, [key]: true }));
    const newErrors = validate(formData);
    setErrors((e) => ({ ...e, [key]: newErrors[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    const newErrors = validate(formData);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setTouched({
        fullName: true,
        email: true,
        password: true,
        confirmPassword: true,
        acceptTerms: true,
      });
      return;
    }

    setSubmitting(true);
    try {
      const [first_name, ...rest] = formData.fullName.trim().split(/\s+/);
      const email = formData.email.trim();
      await register({ username: email, email, first_name, last_name: rest.join(' '),
        role_name: formData.role, password: formData.password });
      navigate('/login');
    } catch (error) {
      setSubmitError(error instanceof Error && error.message
        ? error.message : 'تعذّر إنشاء الحساب. حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  /* ============================================================
     Render
     ============================================================ */
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* ============ Full name ============ */}
      <Field
        id="register-fullName"
        label="الاسم الكامل"
        icon={User}
        error={touched.fullName ? errors.fullName : undefined}
      >
        <input
          id="register-fullName"
          aria-invalid={!!(touched.fullName && errors.fullName)}
          aria-describedby={touched.fullName && errors.fullName ? "register-fullName-error" : undefined}
          ref={nameRef}
          type="text"
          value={formData.fullName}
          onChange={(e) => update('fullName', e.target.value)}
          onBlur={() => onBlur('fullName')}
          placeholder="م. نور الهدى"
          autoComplete="name"
          autoFocus
          className={inputClass(!!(touched.fullName && errors.fullName))}
        />
      </Field>

      {/* ============ Email ============ */}
      <Field
        id="register-email"
        label="البريد الإلكتروني"
        icon={Mail}
        error={touched.email ? errors.email : undefined}
      >
        <input
          id="register-email"
          aria-invalid={!!(touched.email && errors.email)}
          aria-describedby={touched.email && errors.email ? "register-email-error" : undefined}
          type="email"
          value={formData.email}
          onChange={(e) => update('email', e.target.value)}
          onBlur={() => onBlur('email')}
          placeholder="ahmed@moe.gov.sy"
          autoComplete="email"
          dir="ltr"
          className={`${inputClass(!!(touched.email && errors.email))} text-right`}
        />
      </Field>

      {/* ============ Organization ============ */}
      <Field id="register-organization" label="الجهة / المؤسسة" icon={Building2} optional>
        <input
          id="register-organization"
          type="text"
          value={formData.organization}
          onChange={(e) => update('organization', e.target.value)}
          placeholder="وزارة الإسكان والتعمير"
          autoComplete="organization"
          className={inputClass(false)}
        />
      </Field>

      {/* ============ Role ============ */}
      <div>
        <label className="mb-2 block text-sm font-medium text-[#2D1B0E]">
          الدور الوظيفي
        </label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ROLE_OPTIONS.map((opt) => {
            const active = formData.role === opt.value;
            return (
              <motion.button
                key={opt.value}
                type="button"
                onClick={() => update('role', opt.value)}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                className={`relative flex items-start gap-2.5 rounded-xl border p-3 text-right transition ${
                  active
                    ? 'border-[#B87333] bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5] shadow-md ring-2 ring-[#B87333]/20'
                    : 'border-[#E5D5BF] bg-white hover:border-[#E8B67A]'
                }`}
                aria-pressed={active}
              >
                <div
                  className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${
                    active
                      ? 'bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-white'
                      : 'bg-[#FAF3E8] text-[#96754F]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-bold ${
                      active ? 'text-[#6B3A1F]' : 'text-[#2D1B0E]'
                    }`}
                  >
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#96754F]">{opt.hint}</p>
                </div>
                {active && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-[#B87333] text-white shadow"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </motion.div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* ============ Password ============ */}
      <Field
        id="register-password"
        label="كلمة المرور"
        icon={Lock}
        error={touched.password ? errors.password : undefined}
      >
        <div className="relative">
          <input
            id="register-password"
            aria-invalid={!!(touched.password && errors.password)}
            aria-describedby={touched.password && errors.password ? "register-password-error" : undefined}
            type={showPassword ? 'text' : 'password'}
            value={formData.password}
            onChange={(e) => update('password', e.target.value)}
            onBlur={() => onBlur('password')}
            placeholder="••••••••"
            autoComplete="new-password"
            className={`${inputClass(
              !!(touched.password && errors.password)
            )} pl-10`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute left-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
            aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </Field>

      {/* ---------- Password strength ---------- */}
      <AnimatePresence>
        {formData.password && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] p-3">
              {/* Bar */}
              <div className="mb-2 flex items-center justify-between text-[10px] font-bold">
                <span className="text-[#6B4A2E]">قوة كلمة المرور</span>
                <span style={{ color: strength.color }}>{strength.label}</span>
              </div>
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-1 flex-1 rounded-full transition-colors"
                    style={{
                      backgroundColor:
                        i < strength.score ? strength.color : '#E5D5BF',
                    }}
                  />
                ))}
              </div>

              {/* Checks */}
              <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {strength.checks.map((c) => (
                  <div
                    key={c.label}
                    className="flex items-center gap-1.5 text-[10px]"
                  >
                    {c.ok ? (
                      <Check className="h-3 w-3 shrink-0 text-[#6B7A4A]" strokeWidth={3} />
                    ) : (
                      <X className="h-3 w-3 shrink-0 text-[#96754F]" />
                    )}
                    <span
                      className={
                        c.ok ? 'text-[#6B7A4A]' : 'text-[#96754F]'
                      }
                    >
                      {c.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ Confirm password ============ */}
      <Field
        id="register-confirmPassword"
        label="تأكيد كلمة المرور"
        icon={Lock}
        error={touched.confirmPassword ? errors.confirmPassword : undefined}
        success={
          formData.confirmPassword &&
          formData.password === formData.confirmPassword
            ? 'كلمتا المرور متطابقتان'
            : undefined
        }
      >
        <div className="relative">
          <input
            id="register-confirmPassword"
            aria-invalid={!!(touched.confirmPassword && errors.confirmPassword)}
            aria-describedby={touched.confirmPassword && errors.confirmPassword ? "register-confirmPassword-error" : undefined}
            type={showConfirm ? 'text' : 'password'}
            value={formData.confirmPassword}
            onChange={(e) => update('confirmPassword', e.target.value)}
            onBlur={() => onBlur('confirmPassword')}
            placeholder="••••••••"
            autoComplete="new-password"
            className={`${inputClass(
              !!(touched.confirmPassword && errors.confirmPassword)
            )} pl-10`}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            className="absolute left-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#6B3A1F]"
            aria-label={showConfirm ? 'إخفاء' : 'إظهار'}
          >
            {showConfirm ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </Field>

      {/* ============ Terms ============ */}
      <div>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1 transition hover:bg-[#FAF3E8]/50">
          <input
            type="checkbox"
            checked={formData.acceptTerms}
            onChange={(e) => {
              update('acceptTerms', e.target.checked);
              if (touched.acceptTerms) {
                setErrors((er) => ({
                  ...er,
                  acceptTerms: e.target.checked ? undefined : 'مطلوب',
                }));
              }
            }}
            onBlur={() => onBlur('acceptTerms')}
            className="mt-0.5 h-4 w-4 rounded border-[#E5D5BF] text-[#B87333] focus:ring-2 focus:ring-[#B87333]/30"
          />
          <span className="text-xs leading-5 text-[#6B4A2E]">
            أوافق على{' '}
            <Link
              to="/terms"
              className="font-bold text-[#B87333] underline-offset-2 hover:underline"
            >
              الشروط والأحكام
            </Link>{' '}
            و{' '}
            <Link
              to="/privacy"
              className="font-bold text-[#B87333] underline-offset-2 hover:underline"
            >
              سياسة الخصوصية
            </Link>
          </span>
        </label>
        {touched.acceptTerms && errors.acceptTerms && (
          <p className="mt-1 flex items-center gap-1 text-[11px] text-[#B91C1C]">
            <AlertCircle className="h-3 w-3" />
            {errors.acceptTerms}
          </p>
        )}
      </div>

      {/* ============ Submit error ============ */}
      <AnimatePresence>
        {submitError && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {submitError}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ Submit ============ */}
      <motion.button
        type="submit"
        disabled={submitting}
        whileHover={submitting ? undefined : { y: -1 }}
        whileTap={submitting ? undefined : { scale: 0.99 }}
        className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#B87333] to-[#6B3A1F] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-[#B87333]/25 transition hover:shadow-xl hover:shadow-[#B87333]/35 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            جاري إنشاء الحساب...
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4 transition group-hover:-translate-x-0.5" />
            إنشاء الحساب
            <ArrowLeft className="h-4 w-4 opacity-0 transition group-hover:opacity-100 group-hover:-translate-x-1" />
          </>
        )}
        <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      </motion.button>

      {/* ============ Login link ============ */}
      <p className="text-center text-xs text-[#96754F]">
        لديك حساب بالفعل؟{' '}
        <Link
          to="/login"
          className="font-bold text-[#B87333] underline-offset-2 hover:underline"
        >
          تسجيل الدخول
        </Link>
      </p>

      {/* ============ Trust footer ============ */}
      <div className="flex items-center justify-center gap-1.5 pt-1 text-[10px] text-[#96754F]">
        <ShieldCheck className="h-3 w-3 text-[#6B7A4A]" />
        بياناتك محمية بتشفير كامل
      </div>
    </form>
  );
}

/* ============================================================
   Reusable Field wrapper
   ============================================================ */
function Field({
  id,
  label,
  icon: Icon,
  error,
  success,
  optional,
  children,
}: {
  id: string;
  label: string;
  icon: typeof User;
  error?: string;
  success?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-center justify-between text-sm font-medium text-[#2D1B0E]">
        <span>{label}</span>
        {optional && (
          <span className="text-[10px] font-normal text-[#96754F]">اختياري</span>
        )}
      </label>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center pr-3">
          <Icon className="h-4 w-4 text-[#96754F]" />
        </div>
        <div className="register-control">{children}</div>
      </div>
      <AnimatePresence mode="wait">
        {error && (
          <motion.p
            key="err"
            id={id + "-error"}
            aria-live="polite"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#B91C1C]"
          >
            <AlertCircle className="h-3 w-3 shrink-0" />
            {error}
          </motion.p>
        )}
        {success && !error && (
          <motion.p
            key="ok"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#6B7A4A]"
          >
            <Check className="h-3 w-3 shrink-0" />
            {success}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- input class helper ---------- */
function inputClass(hasError: boolean) {
  return `block w-full rounded-lg border bg-white px-3 py-3 text-sm text-[#2D1B0E] placeholder-[#A89080] transition focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]/20'
      : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/30'
  }`;
}