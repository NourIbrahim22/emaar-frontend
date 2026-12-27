import { useEffect, useMemo, useState, useRef, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  ChevronDown,
  CircleUserRound,
  Edit3,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  UserRoundPlus,
  Users,
  X,
  SortAsc,
  Command,
  CheckCircle2,
  AlertTriangle,
  Check,
  Download,
  Trash2,
  UserCheck,
  UserX,
  Activity,
  ArrowUpRight,
  Clock3,
  Layers,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

/* ============================================================
   Types
   ============================================================ */
interface UsersPageProps {
  userRole: UserRole;
}

interface ManagedUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  organization: string;
  isActive: boolean;
  createdAt: string;
  lastLogin: string;
}

type UserFormValues = Pick<
  ManagedUser,
  'fullName' | 'email' | 'role' | 'organization'
>;

type SortKey = 'recent' | 'oldest' | 'name' | 'role';
type StatusFilter = 'all' | 'active' | 'inactive';
type ViewMode = 'cards' | 'table';

/* ============================================================
   Data
   ============================================================ */
const INITIAL_USERS: ManagedUser[] = [
  { id: 1, fullName: 'أحمد الخطيب', email: 'ahmed@moe.gov.sy', role: 'gov_employee', organization: 'وزارة الإسكان', isActive: true, createdAt: '2025-06-10', lastLogin: '2026-02-11' },
  { id: 2, fullName: 'سارة محمود', email: 'sara@moe.gov.sy', role: 'engineer', organization: 'وزارة الإسكان', isActive: true, createdAt: '2025-07-15', lastLogin: '2026-02-11' },
  { id: 3, fullName: 'خالد العلي', email: 'khaled@moe.gov.sy', role: 'gov_employee', organization: 'وزارة الإسكان', isActive: true, createdAt: '2025-08-20', lastLogin: '2026-02-10' },
  { id: 4, fullName: 'ليلى حسن', email: 'layla@worldbank.org', role: 'donor', organization: 'البنك الدولي', isActive: true, createdAt: '2025-09-05', lastLogin: '2026-02-09' },
  { id: 5, fullName: 'يوسف إبراهيم', email: 'yousef@moe.gov.sy', role: 'field_team', organization: 'فريق حلب الميداني', isActive: true, createdAt: '2025-10-12', lastLogin: '2026-02-11' },
  { id: 6, fullName: 'نور الهدى', email: 'noor@moe.gov.sy', role: 'engineer', organization: 'وزارة الإسكان', isActive: false, createdAt: '2025-11-01', lastLogin: '2026-01-20' },
  { id: 7, fullName: 'مدير النظام', email: 'admin@emar.sy', role: 'admin', organization: 'إدارة المنصة', isActive: true, createdAt: '2025-01-01', lastLogin: '2026-02-11' },
];

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'مدير النظام',
  gov_employee: 'موظف حكومي',
  engineer: 'مهندس مدني',
  field_team: 'فريق ميداني',
  donor: 'جهة مانحة',
};

const ROLE_STYLES: Record<
  UserRole,
  { bg: string; text: string; avatarFrom: string; avatarTo: string; icon: typeof ShieldCheck }
> = {
  admin: {
    bg: 'bg-[#8B5A8B]/15',
    text: 'text-[#6B3A6B]',
    avatarFrom: 'from-[#8B5A8B]',
    avatarTo: 'to-[#6B3A6B]',
    icon: ShieldAlert,
  },
  gov_employee: {
    bg: 'bg-[#4A6372]/15',
    text: 'text-[#4A6372]',
    avatarFrom: 'from-[#4A6372]',
    avatarTo: 'to-[#2D4A5C]',
    icon: Building2,
  },
  engineer: {
    bg: 'bg-[#B87333]/15',
    text: 'text-[#8B4513]',
    avatarFrom: 'from-[#B87333]',
    avatarTo: 'to-[#8B4513]',
    icon: Sparkles,
  },
  field_team: {
    bg: 'bg-[#6B7A4A]/15',
    text: 'text-[#6B7A4A]',
    avatarFrom: 'from-[#6B7A4A]',
    avatarTo: 'to-[#4D5938]',
    icon: Users,
  },
  donor: {
    bg: 'bg-[#96754F]/15',
    text: 'text-[#96754F]',
    avatarFrom: 'from-[#96754F]',
    avatarTo: 'to-[#6B4A2E]',
    icon: UserCheck,
  },
};

const ROLE_OPTIONS: UserRole[] = ['admin', 'gov_employee', 'engineer', 'field_team', 'donor'];

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('ar-SY', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d));

/* ============================================================
   RoleBadge
   ============================================================ */
function RoleBadge({ role }: { role: UserRole }) {
  const style = ROLE_STYLES[role];
  const Icon = style.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full ${style.bg} ${style.text} px-2.5 py-1 text-[10px] font-bold`}
    >
      <Icon className="h-3 w-3" />
      {ROLE_LABELS[role]}
    </span>
  );
}

/* ============================================================
   StatusToggle
   ============================================================ */
function StatusToggle({
  isActive,
  onToggle,
  userName,
}: {
  isActive: boolean;
  onToggle: () => void;
  userName: string;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isActive}
      aria-label={`${isActive ? 'تعطيل' : 'تفعيل'} حساب ${userName}`}
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B87333]/40 ${
        isActive
          ? 'border-[#6B7A4A]/30 bg-[#6B7A4A]/10 text-[#6B7A4A] hover:bg-[#6B7A4A]/20'
          : 'border-[#E5D5BF] bg-[#FAF3E8] text-[#96754F] hover:bg-[#E5D5BF]'
      }`}
    >
      <span>{isActive ? 'نشط' : 'غير نشط'}</span>
      <span
        className={`relative h-4 w-7 rounded-full p-0.5 transition-colors ${
          isActive ? 'bg-[#6B7A4A]' : 'bg-[#96754F]'
        }`}
      >
        <motion.span
          initial={false}
          animate={{ x: isActive ? 0 : -12 }}
          transition={{
            type: 'spring',
            stiffness: 500,
            damping: 32,
            duration: reduceMotion ? 0 : undefined,
          }}
          className="block h-3 w-3 rounded-full bg-white shadow-sm"
        />
      </span>
    </button>
  );
}

/* ============================================================
   UserCard
   ============================================================ */
function UserCard({
  user,
  index,
  onOpen,
  onToggle,
  selected,
  onSelect,
  reduceMotion,
}: {
  user: ManagedUser;
  index: number;
  onOpen: () => void;
  onToggle: () => void;
  selected: boolean;
  onSelect: () => void;
  reduceMotion: boolean;
}) {
  const style = ROLE_STYLES[user.role];
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.97 }}
      transition={{
        duration: reduceMotion ? 0 : 0.3,
        delay: reduceMotion ? 0 : Math.min(index * 0.04, 0.2),
      }}
      className={`group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${
        selected
          ? 'border-[#B87333] ring-2 ring-[#B87333]/20'
          : 'border-[#E5D5BF] hover:border-[#B87333]'
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={onSelect}
          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border-2 transition ${
            selected
              ? 'border-[#B87333] bg-[#B87333] text-white'
              : 'border-[#E5D5BF] bg-white text-transparent hover:border-[#B87333]'
          }`}
          aria-label={selected ? 'إلغاء التحديد' : 'تحديد'}
          aria-pressed={selected}
        >
          <Check className="h-3 w-3" strokeWidth={3} />
        </button>

        <button
          onClick={onOpen}
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${style.avatarFrom} ${style.avatarTo} text-lg font-black text-white shadow-md`}
        >
          {user.fullName.slice(0, 1)}
        </button>

        <div className="min-w-0 flex-1">
          <button onClick={onOpen} className="block w-full text-right">
            <h3 className="truncate text-sm font-extrabold text-[#2D1B0E] transition group-hover:text-[#6B3A1F]">
              {user.fullName}
            </h3>
            <p className="mt-0.5 truncate text-[11px] text-[#96754F]">{user.organization}</p>
          </button>
        </div>

        <button
          onClick={onOpen}
          aria-label={`تفاصيل ${user.fullName}`}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#B87333]"
        >
          <CircleUserRound className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <RoleBadge role={user.role} />
        <StatusToggle isActive={user.isActive} onToggle={onToggle} userName={user.fullName} />
      </div>

      <div className="mt-3 flex items-center gap-1.5 border-t border-[#E5D5BF]/60 pt-2.5 text-[10px] text-[#96754F]">
        <Mail className="h-3 w-3 shrink-0" />
        <span className="truncate" dir="ltr">
          {user.email}
        </span>
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[9px] text-[#96754F]">
        <span className="flex items-center gap-0.5">
          <Clock3 className="h-2.5 w-2.5" />
          آخر دخول: {formatDate(user.lastLogin)}
        </span>
        <span className="font-mono">#{String(user.id).padStart(3, '0')}</span>
      </div>
    </motion.article>
  );
}

/* ============================================================
   UserDetailsDrawer
   ============================================================ */
function UserDetailsDrawer({
  user,
  onClose,
  onToggle,
  onEdit,
  onDelete,
}: {
  user: ManagedUser;
  onClose: () => void;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const style = ROLE_STYLES[user.role];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-[#1A0F0A]/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.aside
        initial={{ x: reduceMotion ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduceMotion ? 0 : '100%' }}
        transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 280 }}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-details-title"
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] px-5 pb-6 pt-6 text-white">
          <div className="pointer-events-none absolute -left-10 -top-16 h-48 w-48 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${style.avatarFrom} ${style.avatarTo} text-xl font-black text-white ring-2 ring-white/20`}
              >
                {user.fullName.slice(0, 1)}
              </span>
              <div>
                <p className="text-[10px] font-mono text-[#E8B67A]">
                  USR-{String(user.id).padStart(4, '0')}
                </p>
                <h2 id="user-details-title" className="mt-0.5 text-base font-extrabold leading-6">
                  {user.fullName}
                </h2>
                <p className="mt-0.5 text-[11px] text-white/70">{user.organization}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="relative mt-4 flex flex-wrap items-center gap-2">
            <RoleBadge role={user.role} />
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                user.isActive
                  ? 'bg-[#6B7A4A]/20 text-[#8FBC8F]'
                  : 'bg-white/10 text-white/60'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  user.isActive ? 'bg-[#8FBC8F]' : 'bg-white/40'
                }`}
              />
              {user.isActive ? 'نشط' : 'غير نشط'}
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-4 p-5">
          <section>
            <h3 className="mb-2 text-xs font-extrabold text-[#2D1B0E]">بيانات الحساب</h3>
            <div className="space-y-2">
              <InfoRow icon={Mail} label="البريد الإلكتروني" value={user.email} dir="ltr" />
              <InfoRow icon={Building2} label="المؤسسة" value={user.organization} />
              <InfoRow
                icon={CalendarDays}
                label="تاريخ التسجيل"
                value={formatDate(user.createdAt)}
              />
              <InfoRow icon={Clock3} label="آخر دخول" value={formatDate(user.lastLogin)} />
            </div>
          </section>

          <section className="rounded-xl border border-[#E5D5BF] bg-[#FAF3E8]/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-extrabold text-[#2D1B0E]">حالة الوصول</h3>
                <p className="mt-0.5 text-[10px] text-[#96754F]">
                  تحكم في إمكانية وصول الحساب
                </p>
              </div>
              <StatusToggle isActive={user.isActive} onToggle={onToggle} userName={user.fullName} />
            </div>
          </section>

          <div className="flex flex-col gap-2 border-t border-[#E5D5BF]/60 pt-4 sm:flex-row">
            <button
              onClick={onEdit}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-3 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg"
            >
              <Edit3 className="h-3.5 w-3.5" />
              تعديل البيانات
            </button>
            <button
              onClick={onDelete}
              className="grid h-9 w-9 place-items-center rounded-lg border border-red-200 bg-white text-red-600 transition hover:bg-red-50"
              aria-label="حذف"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </motion.aside>
    </motion.div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  dir,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
  dir?: 'ltr' | 'rtl';
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-[#E5D5BF] bg-white p-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#FAF3E8] text-[#6B3A1F]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-[#96754F]">{label}</p>
        <p className="mt-0.5 truncate text-xs font-bold text-[#2D1B0E]" dir={dir}>
          {value}
        </p>
      </div>
    </div>
  );
}

/* ============================================================
   UserFormDrawer
   ============================================================ */
function UserFormDrawer({
  user,
  onClose,
  onSave,
}: {
  user: ManagedUser | null;
  onClose: () => void;
  onSave: (values: UserFormValues) => void;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [role, setRole] = useState<UserRole>(user?.role ?? 'engineer');
  const [organization, setOrganization] = useState(user?.organization ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'الاسم مطلوب';
    if (!email.trim() || !email.includes('@')) errs.email = 'بريد صالح مطلوب';
    if (!organization.trim()) errs.organization = 'المؤسسة مطلوبة';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSave({
      fullName: fullName.trim(),
      email: email.trim(),
      role,
      organization: organization.trim(),
    });
  };

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-[#1A0F0A]/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.aside
        initial={{ x: reduceMotion ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduceMotion ? 0 : '100%' }}
        transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 280 }}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-form-title"
      >
        <div className="bg-gradient-to-br from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] px-5 py-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#E8B67A]">
                {user ? <Edit3 className="h-4 w-4" /> : <UserRoundPlus className="h-4 w-4" />}
              </span>
              <h2 id="user-form-title" className="text-base font-extrabold">
                {user ? 'تعديل بيانات المستخدم' : 'إضافة مستخدم جديد'}
              </h2>
              <p className="mt-1 text-[11px] text-white/70">
                أدخل بيانات الحساب والجهة والدور المناسب.
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col p-5">
          <div className="space-y-3">
            <FormField
              label="الاسم الكامل"
              required
              value={fullName}
              onChange={setFullName}
              placeholder="مثال: أحمد الخطيب"
              error={errors.fullName}
            />
            <FormField
              label="البريد الإلكتروني"
              required
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="name@organization.sy"
              error={errors.email}
              dir="ltr"
            />
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
                الدور <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="h-11 w-full appearance-none rounded-lg border border-[#E5D5BF] bg-[#FAF3E8] px-3 pl-8 text-xs font-bold text-[#2D1B0E] outline-none transition focus:border-[#B87333] focus:bg-white focus:ring-2 focus:ring-[#B87333]/20"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#96754F]" />
              </div>
            </div>
            <FormField
              label="الجهة / المؤسسة"
              required
              value={organization}
              onChange={setOrganization}
              placeholder="مثال: وزارة الإسكان"
              error={errors.organization}
            />
          </div>

          <div className="mt-auto flex gap-2 border-t border-[#E5D5BF]/60 pt-4">
            <button
              type="submit"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:shadow-lg"
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              {user ? 'حفظ التعديلات' : 'إضافة المستخدم'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E5D5BF] bg-white px-4 py-2.5 text-xs font-bold text-[#6B4A2E] transition hover:bg-[#FAF3E8]"
            >
              إلغاء
            </button>
          </div>
        </form>
      </motion.aside>
    </motion.div>
  );
}

function FormField({
  label,
  required,
  value,
  onChange,
  placeholder,
  error,
  type = 'text',
  dir,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  type?: string;
  dir?: 'ltr' | 'rtl';
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold text-[#2D1B0E]">
        {label}
        {required && <span className="mr-1 text-red-500">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        dir={dir}
        className={`h-11 w-full rounded-lg border bg-[#FAF3E8] px-3 text-xs text-[#2D1B0E] placeholder-[#96754F] outline-none transition focus:bg-white focus:ring-2 ${
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
            : 'border-[#E5D5BF] focus:border-[#B87333] focus:ring-[#B87333]/20'
        }`}
      />
      {error && (
        <p className="mt-1 flex items-center gap-1 text-[10px] text-red-600">
          <AlertTriangle className="h-3 w-3" />
          {error}
        </p>
      )}
    </div>
  );
}

/* ============================================================
   Main
   ============================================================ */
export default function UsersPage({ userRole }: UsersPageProps) {
  const reduceMotion = useReducedMotion() ?? false;

  const [users, setUsers] = useState<ManagedUser[]>(INITIAL_USERS);
  const [query, setQuery] = useState('');
  const [filterRole, setFilterRole] = useState<UserRole | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('recent');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [formUser, setFormUser] = useState<ManagedUser | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const kpis = useMemo(() => {
    const active = users.filter((u) => u.isActive).length;
    const byRole = (r: UserRole) => users.filter((u) => u.role === r).length;
    const newThisMonth = users.filter(
      (u) => new Date(u.createdAt) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    ).length;
    return { total: users.length, active, inactive: users.length - active, byRole, newThisMonth };
  }, [users]);

  const filtered = useMemo(() => {
    let list = users;

    if (filterRole !== 'all') list = list.filter((u) => u.role === filterRole);
    if (filterStatus === 'active') list = list.filter((u) => u.isActive);
    if (filterStatus === 'inactive') list = list.filter((u) => !u.isActive);

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.organization.toLowerCase().includes(q)
      );
    }

    const sorted = [...list];
    switch (sortKey) {
      case 'recent':
        sorted.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
        break;
      case 'oldest':
        sorted.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
        break;
      case 'name':
        sorted.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ar'));
        break;
      case 'role':
        sorted.sort((a, b) => a.role.localeCompare(b.role));
        break;
    }
    return sorted;
  }, [users, filterRole, filterStatus, query, sortKey]);

  const selectedUser = users.find((u) => u.id === selectedUserId) ?? null;

  const toggleUserStatus = (id: number) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, isActive: !u.isActive } : u))
    );
    setToast('تم تحديث حالة الحساب');
  };

  const handleDelete = (id: number) => {
    setUsers((prev) => prev.filter((u) => u.id !== id));
    setSelectedUserId(null);
    setToast('تم حذف المستخدم');
  };

  const handleBulkToggle = (activate: boolean) => {
    setUsers((prev) =>
      prev.map((u) => (selectedIds.has(u.id) ? { ...u, isActive: activate } : u))
    );
    setToast(`تم ${activate ? 'تفعيل' : 'تعطيل'} ${selectedIds.size} حساب`);
    setSelectedIds(new Set());
  };

  const handleExport = () => {
    const headers = ['id', 'fullName', 'email', 'role', 'organization', 'isActive'];
    const rows = users.map((u) =>
      headers.map((h) => JSON.stringify((u as any)[h])).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('تم تصدير المستخدمين');
  };

  const resetFilters = () => {
    setQuery('');
    setFilterRole('all');
    setFilterStatus('all');
  };

  const hasActiveFilters =
    query.trim() !== '' || filterRole !== 'all' || filterStatus !== 'all';

  const openCreateForm = () => {
    setSelectedUserId(null);
    setFormUser(null);
    setIsFormOpen(true);
  };

  const openEditForm = (user: ManagedUser) => {
    setSelectedUserId(null);
    setFormUser(user);
    setIsFormOpen(true);
  };

  const saveUser = (values: UserFormValues) => {
    if (formUser) {
      setUsers((prev) =>
        prev.map((u) => (u.id === formUser.id ? { ...u, ...values } : u))
      );
      setToast('تم تحديث البيانات');
      setSelectedUserId(formUser.id);
    } else {
      const nextId = Math.max(0, ...users.map((u) => u.id)) + 1;
      const newUser: ManagedUser = {
        id: nextId,
        ...values,
        isActive: true,
        createdAt: new Date().toISOString().split('T')[0],
        lastLogin: new Date().toISOString().split('T')[0],
      };
      setUsers((prev) => [newUser, ...prev]);
      setToast('تم إضافة المستخدم');
    }
    setIsFormOpen(false);
    setFormUser(null);
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map((u) => u.id)));
  };

  /* ============================================================
     Render
     ============================================================ */
  return (
    <MainLayout userRole={userRole}>
      <motion.div
        className="space-y-5 pb-8"
        variants={{
          hidden: { opacity: 0 },
          visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
        }}
        initial="hidden"
        animate="visible"
      >
        {/* HERO */}
        <motion.header
          variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] p-6 text-white shadow-xl sm:p-8"
        >
          <div className="pointer-events-none absolute -left-10 -top-20 h-56 w-56 rounded-full bg-[#B87333]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-10 h-56 w-56 rounded-full bg-[#E8B67A]/15 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-[#E8B67A]">
                <Users className="h-3.5 w-3.5" />
                مساحة إدارة الوصول
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                إدارة المستخدمين
              </h1>
              <p className="mt-2 max-w-xl text-sm text-white/70">
                نظّم حسابات المنصة، راجع الأدوار، وتحكم بحالة الوصول.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExport}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white/80 transition hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                تصدير
              </button>
              <button
                onClick={openCreateForm}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#B87333] to-[#E8B67A] px-4 py-2.5 text-xs font-extrabold text-[#2D1B0E] shadow-lg shadow-[#B87333]/30 transition hover:shadow-xl"
              >
                <Plus className="h-4 w-4" />
                مستخدم جديد
              </button>
            </div>
          </div>
        </motion.header>

        {/* KPIs */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KpiChip icon={Users} label="إجمالي" value={String(kpis.total)} accent="#6B3A1F" />
          <KpiChip
            icon={UserCheck}
            label="نشط"
            value={String(kpis.active)}
            accent="#6B7A4A"
            trend
          />
          <KpiChip
            icon={UserX}
            label="غير نشط"
            value={String(kpis.inactive)}
            accent="#96754F"
          />
          <KpiChip
            icon={Activity}
            label="جديد هذا الشهر"
            value={String(kpis.newThisMonth)}
            accent="#B87333"
          />
        </motion.section>

        {/* TOOLBAR */}
        <motion.section
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#96754F]" />
              <input
                aria-label="ابحث بالاسم، البريد، أو المؤسسة"
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالاسم، البريد، أو المؤسسة..."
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

            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as UserRole | 'all')}
              className="h-10 rounded-lg border border-[#E5D5BF] bg-white px-2.5 text-xs font-medium text-[#6B4A2E] outline-none transition hover:bg-[#FAF3E8] focus:border-[#B87333]"
            >
              <option value="all">كل الأدوار</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>

            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-10 rounded-lg border border-[#E5D5BF] bg-white px-2.5 text-xs font-medium text-[#6B4A2E] outline-none transition hover:bg-[#FAF3E8] focus:border-[#B87333]"
            >
              <option value="recent">الأحدث</option>
              <option value="oldest">الأقدم</option>
              <option value="name">الاسم</option>
              <option value="role">الدور</option>
            </select>

            <div className="flex items-center gap-0.5 rounded-lg border border-[#E5D5BF] bg-white p-0.5">
              {[
                { id: 'cards' as const, icon: Layers, label: 'بطاقات' },
                { id: 'table' as const, icon: SortAsc, label: 'جدول' },
              ].map((v) => {
                const Icon = v.icon;
                const active = viewMode === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setViewMode(v.id)}
                    className={`grid h-8 w-8 place-items-center rounded-md transition ${
                      active ? 'bg-[#6B3A1F] text-white' : 'text-[#6B4A2E] hover:bg-[#FAF3E8]'
                    }`}
                    aria-label={v.label}
                    aria-pressed={active}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status chips */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-[#96754F]">الحالة:</span>
            {(['all', 'active', 'inactive'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                  filterStatus === s
                    ? 'border-[#B87333] bg-[#B87333] text-white'
                    : 'border-[#E5D5BF] bg-white text-[#6B4A2E] hover:border-[#B87333]/40'
                }`}
              >
                {s === 'all' ? 'الكل' : s === 'active' ? 'نشط' : 'غير نشط'}
              </button>
            ))}
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="ml-auto flex items-center gap-0.5 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600 transition hover:bg-red-100"
              >
                <X className="h-2.5 w-2.5" />
                مسح
              </button>
            )}
            {selectedIds.size > 0 && (
              <div className="ml-auto flex items-center gap-1.5">
                <button
                  onClick={() => handleBulkToggle(true)}
                  className="flex items-center gap-1 rounded-full bg-[#6B7A4A] px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-[#4D5938]"
                >
                  <UserCheck className="h-2.5 w-2.5" />
                  تفعيل ({selectedIds.size})
                </button>
                <button
                  onClick={() => handleBulkToggle(false)}
                  className="flex items-center gap-1 rounded-full bg-[#96754F] px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-[#6B4A2E]"
                >
                  <UserX className="h-2.5 w-2.5" />
                  تعطيل
                </button>
              </div>
            )}
          </div>
        </motion.section>

        {/* Select all */}
        {filtered.length > 0 && (
          <div className="flex items-center gap-2 px-1">
            <button
              onClick={handleSelectAll}
              className="flex items-center gap-1.5 text-[11px] font-bold text-[#96754F] transition hover:text-[#6B3A1F]"
            >
              {selectedIds.size === filtered.length ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#B87333]" />
              ) : (
                <CircleUserRound className="h-3.5 w-3.5" />
              )}
              تحديد الكل ({filtered.length})
            </button>
            <span className="text-[10px] text-[#96754F]">
              · {filtered.length} من {users.length}
            </span>
          </div>
        )}

        {/* RESULTS */}
        <AnimatePresence mode="wait">
          {filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-[#E5D5BF] bg-white p-12 text-center shadow-sm"
            >
              <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#FAF3E8] text-[#96754F]">
                <Users className="h-8 w-8" />
              </div>
              <h2 className="text-lg font-bold text-[#2D1B0E]">لا نتائج مطابقة</h2>
              <p className="mt-1 text-sm text-[#96754F]">
                {hasActiveFilters ? 'جرّب مسح الفلاتر' : 'ابدأ بإضافة أول مستخدم'}
              </p>
              {hasActiveFilters ? (
                <button
                  onClick={resetFilters}
                  className="mt-4 rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  مسح الفلاتر
                </button>
              ) : (
                <button
                  onClick={openCreateForm}
                  className="mt-4 flex items-center gap-1.5 mx-auto rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  <Plus className="h-4 w-4" />
                  مستخدم جديد
                </button>
              )}
            </motion.div>
          ) : viewMode === 'cards' ? (
            <motion.section
              key="cards"
              layout
              className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3"
            >
              <AnimatePresence mode="popLayout">
                {filtered.map((user, idx) => (
                  <UserCard
                    key={user.id}
                    user={user}
                    index={idx}
                    reduceMotion={reduceMotion}
                    selected={selectedIds.has(user.id)}
                    onSelect={() => toggleSelect(user.id)}
                    onOpen={() => setSelectedUserId(user.id)}
                    onToggle={() => toggleUserStatus(user.id)}
                  />
                ))}
              </AnimatePresence>
            </motion.section>
          ) : (
            <motion.div key="table" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <UsersTable
                users={filtered}
                selectedIds={selectedIds}
                onToggleSelect={toggleSelect}
                onOpen={(u) => setSelectedUserId(u.id)}
                onToggleStatus={toggleUserStatus}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {selectedUser && (
          <UserDetailsDrawer
            user={selectedUser}
            onClose={() => setSelectedUserId(null)}
            onToggle={() => toggleUserStatus(selectedUser.id)}
            onEdit={() => openEditForm(selectedUser)}
            onDelete={() => handleDelete(selectedUser.id)}
          />
        )}
        {isFormOpen && (
          <UserFormDrawer
            key={formUser?.id ?? 'new-user'}
            user={formUser}
            onClose={() => {
              setIsFormOpen(false);
              setFormUser(null);
            }}
            onSave={saveUser}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            className="fixed bottom-6 left-1/2 z-[110] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-[#6B7A4A]/30 bg-white px-4 py-3 text-xs font-bold text-[#6B7A4A] shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
            <button
              onClick={() => setToast(null)}
              className="ml-1 rounded p-0.5 text-[#96754F] hover:bg-[#FAF3E8]"
              aria-label="إغلاق"
            >
              <X className="h-3 w-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}

/* ============================================================
   KpiChip
   ============================================================ */
function KpiChip({
  icon: Icon,
  label,
  value,
  accent,
  trend,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  accent: string;
  trend?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#E5D5BF] bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-medium text-[#96754F]">{label}</p>
          <p className="mt-0.5 text-lg font-extrabold text-[#2D1B0E] tabular-nums">{value}</p>
          {trend && (
            <p className="mt-0.5 flex items-center gap-0.5 text-[9px] font-bold text-[#6B7A4A]">
              <ArrowUpRight className="h-2 w-2" />
              نشط
            </p>
          )}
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

/* ============================================================
   UsersTable
   ============================================================ */
function UsersTable({
  users,
  selectedIds,
  onToggleSelect,
  onOpen,
  onToggleStatus,
}: {
  users: ManagedUser[];
  selectedIds: Set<number>;
  onToggleSelect: (id: number) => void;
  onOpen: (u: ManagedUser) => void;
  onToggleStatus: (id: number) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5D5BF] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-right">
          <thead className="bg-[#FAF3E8]">
            <tr>
              <th className="w-8 px-3 py-3" />
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">المستخدم</th>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">الدور</th>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">المؤسسة</th>
              <th className="px-3 py-3 text-[10px] font-bold text-[#96754F]">الحالة</th>
              <th className="px-3 py-3 text-center text-[10px] font-bold text-[#96754F]">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const selected = selectedIds.has(u.id);
              return (
                <tr key={u.id} className="border-t border-[#E5D5BF]/60 transition hover:bg-[#FAF3E8]/60">
                  <td className="px-3 py-2.5">
                    <button
                      onClick={() => onToggleSelect(u.id)}
                      className={`grid h-4 w-4 place-items-center rounded border-2 transition ${
                        selected
                          ? 'border-[#B87333] bg-[#B87333] text-white'
                          : 'border-[#E5D5BF] bg-white text-transparent'
                      }`}
                      aria-label={selected ? 'إلغاء' : 'تحديد'}
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <button onClick={() => onOpen(u)} className="flex items-center gap-2 text-right">
                      <div
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br ${ROLE_STYLES[u.role].avatarFrom} ${ROLE_STYLES[u.role].avatarTo} text-xs font-black text-white`}
                      >
                        {u.fullName.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#2D1B0E]">{u.fullName}</p>
                        <p className="truncate text-[10px] text-[#96754F]" dir="ltr">
                          {u.email}
                        </p>
                      </div>
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <RoleBadge role={u.role} />
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-[#6B4A2E]">{u.organization}</td>
                  <td className="px-3 py-2.5">
                    <button
                      onClick={() => onToggleStatus(u.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                        u.isActive
                          ? 'bg-[#6B7A4A]/10 text-[#6B7A4A] hover:bg-[#6B7A4A]/20'
                          : 'bg-[#FAF3E8] text-[#96754F] hover:bg-[#E5D5BF]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${u.isActive ? 'bg-[#6B7A4A]' : 'bg-[#96754F]'}`}
                      />
                      {u.isActive ? 'نشط' : 'غير نشط'}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <button
                      onClick={() => onOpen(u)}
                      className="grid h-6 w-6 mx-auto place-items-center rounded text-[#96754F] transition hover:bg-[#FAF3E8] hover:text-[#B87333]"
                      aria-label="عرض"
                    >
                      <CircleUserRound className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}