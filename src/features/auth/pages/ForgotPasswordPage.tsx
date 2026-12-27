import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { KeyRound, Loader2, Lock, Mail } from 'lucide-react';
import { confirmPasswordReset, requestPasswordReset } from '../../../lib/api';
import { AuthLayout, Field, inputClass } from './LoginPage';

type Step = 'email' | 'sent' | 'confirm' | 'done';

export default function ForgotPasswordPage() {
  const [token, setToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '');
  const [step, setStep] = useState<Step>(token ? 'confirm' : 'email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setError('');
    if (step === 'sent') {
      setStep('confirm');
      return;
    }
    setLoading(true);
    try {
      if (step === 'email') {
        const response = await requestPasswordReset(email.trim());
        setMessage(response.detail);
        setToken(import.meta.env.DEV ? response.reset_token ?? '' : '');
        setStep('sent');
      } else if (step === 'confirm') {
        const response = await confirmPasswordReset(token.trim(), password);
        setToken('');
        setPassword('');
        setMessage(response.detail);
        setStep('done');
      }
    } catch (e) {
      setError(e instanceof Error && /[؀-ۿ]/.test(e.message)
        ? e.message : 'تعذّر إتمام الطلب. تحقق من الاتصال بالخادم وأعد المحاولة.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h2 className="text-2xl font-bold text-[#3E2A20]">استعادة كلمة المرور</h2>
      <p role="status" className="mb-6 mt-1 text-sm text-[#6B5B4A]">
        {step === 'email' ? 'أدخل البريد الإلكتروني المرتبط بحسابك'
          : step === 'confirm' ? 'أدخل رمز الاستعادة وكلمة المرور الجديدة' : message}
      </p>
      {step !== 'done' && (
        <motion.form onSubmit={submit} initial="hidden" animate="show" className="space-y-5">
          {step === 'email' && (
            <Field label="البريد الإلكتروني" icon={<Mail className="h-5 w-5" />}>
              <input required type="email" autoComplete="email" dir="ltr" className={inputClass}
                placeholder="example@domain.com" value={email} disabled={loading}
                onChange={event => setEmail(event.target.value)} />
            </Field>
          )}
          {step === 'sent' && token && (
            <Field label="رمز الاستعادة للاختبار فقط" icon={<KeyRound className="h-5 w-5" />}>
              <input readOnly dir="ltr" className={inputClass} value={token} onFocus={event => event.target.select()} />
            </Field>
          )}
          {step === 'confirm' && (
            <>
              <Field label="رمز الاستعادة" icon={<KeyRound className="h-5 w-5" />}>
                <input required name="token" autoComplete="one-time-code" dir="ltr" className={inputClass}
                  value={token} disabled={loading} onChange={event => setToken(event.target.value)} />
              </Field>
              <Field label="كلمة المرور الجديدة" icon={<Lock className="h-5 w-5" />}>
                <input required minLength={8} type="password" autoComplete="new-password" dir="ltr"
                  className={inputClass} value={password} disabled={loading}
                  onChange={event => setPassword(event.target.value)} />
              </Field>
            </>
          )}
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold leading-5 text-red-700">{error}</p>}
          <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="group relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-l from-[#D97706] via-[#C2622F] to-[#8A3B1E] py-4 font-bold text-white shadow-[0_14px_30px_-12px_rgba(154,69,36,0.8)] focus-visible:ring-2 focus-visible:ring-[#3E2A20] focus-visible:ring-offset-2 disabled:cursor-wait">
            <span className="relative flex items-center gap-2">
              {loading ? <><Loader2 className="h-5 w-5 animate-spin" /> جارٍ الإرسال...</>
                : step === 'email' ? 'إرسال رابط الاستعادة'
                  : step === 'sent' ? 'إدخال رمز الاستعادة' : 'تعيين كلمة المرور'}
            </span>
          </motion.button>
          {step !== 'sent' && (
            <button type="button" disabled={loading} className="font-bold text-[#C2622F] hover:text-[#8A3B1E]"
              onClick={() => {
                setError('');
                setPassword('');
                setToken('');
                setStep(step === 'email' ? 'confirm' : 'email');
              }}>
              {step === 'email' ? 'لدي رمز استعادة' : 'طلب رمز جديد'}
            </button>
          )}
        </motion.form>
      )}
      <p className="mt-6 text-center text-sm text-[#6B5B4A]">
        <Link to="/login" className="font-bold text-[#C2622F] hover:text-[#8A3B1E]">العودة لتسجيل الدخول</Link>
      </p>
    </AuthLayout>
  );
}
