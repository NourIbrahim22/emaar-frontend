import { Link } from 'react-router-dom';
import RegisterForm from '../../../components/RegisterForm';

export default function RegisterPage() {
  return (
    <div className="auth-page min-h-screen flex">
      <div className="auth-visual relative hidden lg:flex lg:w-1/2 overflow-hidden items-center justify-center">
        <div className="relative z-10 text-center px-12">
          <h2 className="text-4xl font-bold text-[#3E2A20] mb-6">انضم إلى فريق إعادة الإعمار</h2>
          <p className="text-lg text-[#6B5B4A] leading-relaxed">
            سجّل حسابك للوصول إلى أدوات التقييم والتخطيط وإدارة المشاريع
          </p>
          <p className="mt-8 text-xs tracking-wide text-[#6B5B4A]">معاً نحو إعادة بناء أكثر استدامة</p>
        </div>
      </div>

      <div className="auth-form-panel w-full lg:w-1/2 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-md py-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-[#3E2A20] mb-2">إعمار</h1>
            <p className="text-sm text-slate-500">منصة تخطيط إعادة الإعمار الذكية</p>
          </div>

          <div className="auth-form-card bg-white p-8 rounded-2xl">
            <h2 className="text-2xl font-bold text-[#3E2A20] mb-2">إنشاء حساب جديد</h2>
            <p className="text-sm text-slate-500 mb-8">املأ البيانات التالية للانضمام إلى المنصة</p>
            
            <RegisterForm />
            
            <p className="mt-6 text-center text-sm text-slate-600">
              لديك حساب بالفعل؟{' '}
              <Link to="/login" className="text-[#9D533E] hover:text-[#9D533E] font-bold">
                تسجيل الدخول
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}