import { useEffect, useMemo, useState, type FormEvent } from 'react';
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
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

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
}

type UserFormValues = Pick<ManagedUser, 'fullName' | 'email' | 'role' | 'organization'>;

const initialUsers: ManagedUser[] = [
  { id: 1, fullName: 'أحمد الخطيب', email: 'ahmed@moe.gov.sy', role: 'gov_employee', organization: 'وزارة الإسكان', isActive: true },
  { id: 2, fullName: 'سارة محمود', email: 'sara@moe.gov.sy', role: 'engineer', organization: 'وزارة الإسكان', isActive: true },
  { id: 3, fullName: 'خالد العلي', email: 'khaled@moe.gov.sy', role: 'gov_employee', organization: 'وزارة الإسكان', isActive: true },
  { id: 4, fullName: 'ليلى حسن', email: 'layla@worldbank.org', role: 'donor', organization: 'البنك الدولي', isActive: true },
  { id: 5, fullName: 'يوسف إبراهيم', email: 'yousef@moe.gov.sy', role: 'field_team', organization: 'فريق حلب الميداني', isActive: true },
  { id: 6, fullName: 'نور الهدى', email: 'noor@moe.gov.sy', role: 'engineer', organization: 'وزارة الإسكان', isActive: false },
  { id: 7, fullName: 'مدير النظام', email: 'admin@emar.sy', role: 'admin', organization: 'إدارة المنصة', isActive: true },
];

const roleLabels = {
  admin: 'مدير النظام',
  gov_employee: 'موظف حكومي',
  engineer: 'مهندس مدني',
  field_team: 'فريق ميداني',
  donor: 'جهة مانحة',
} satisfies Record<UserRole, string>;

const roleStyles: Record<UserRole, { badge: string; avatar: string; icon: string }> = {
  admin: {
    badge: 'border-violet-200 bg-violet-50 text-violet-700',
    avatar: 'from-violet-700 to-indigo-500',
    icon: 'text-violet-600',
  },
  gov_employee: {
    badge: 'border-blue-200 bg-blue-50 text-blue-700',
    avatar: 'from-blue-700 to-cyan-500',
    icon: 'text-blue-600',
  },
  engineer: {
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    avatar: 'from-amber-600 to-orange-400',
    icon: 'text-amber-600',
  },
  field_team: {
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    avatar: 'from-emerald-700 to-teal-500',
    icon: 'text-emerald-600',
  },
  donor: {
    badge: 'border-slate-200 bg-slate-100 text-slate-700',
    avatar: 'from-slate-600 to-slate-400',
    icon: 'text-slate-600',
  },
};

const roleOptions: UserRole[] = ['admin', 'gov_employee', 'engineer', 'field_team', 'donor'];

function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${roleStyles[role].badge}`}>
      <ShieldCheck className="h-3.5 w-3.5" />
      {roleLabels[role]}
    </span>
  );
}

function StatusToggle({ isActive, onToggle, userName }: {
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
      className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-100 ${
        isActive
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
      }`}
    >
      <span>{isActive ? 'نشط' : 'غير نشط'}</span>
      <span className={`relative h-5 w-9 rounded-full p-0.5 transition-colors ${isActive ? 'bg-emerald-500' : 'bg-slate-300'}`}>
        <motion.span
          initial={false}
          animate={{ x: isActive ? 0 : -16 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32, duration: reduceMotion ? 0 : undefined }}
          className="block h-4 w-4 rounded-full bg-white shadow-sm"
        />
      </span>
    </button>
  );
}

function UserCard({ user, index, onOpen, onToggle, reduceMotion }: {
  user: ManagedUser;
  index: number;
  onOpen: () => void;
  onToggle: () => void;
  reduceMotion: boolean;
}) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.97 }}
      transition={{ duration: reduceMotion ? 0 : 0.32, delay: reduceMotion ? 0 : Math.min(index * 0.045, 0.25) }}
      whileHover={reduceMotion ? undefined : { y: -4 }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:border-amber-300 hover:shadow-[0_18px_42px_-24px_rgba(27,42,74,0.42)]"
    >
      <span className="absolute inset-x-0 top-0 h-1 origin-right scale-x-0 bg-gradient-to-l from-amber-400 to-orange-500 transition-transform duration-300 group-hover:scale-x-100" />
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={onOpen} className="flex min-w-0 items-center gap-3 text-right">
          <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-lg font-black text-white shadow-sm ${roleStyles[user.role].avatar}`}>
            {user.fullName.slice(0, 1)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-extrabold text-slate-800 transition-colors group-hover:text-[#5C4033]">{user.fullName}</span>
            <span className="mt-1 block truncate text-xs text-slate-500">{user.organization}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`تفاصيل ${user.fullName}`}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-700"
        >
          <CircleUserRound className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <RoleBadge role={user.role} />
        <StatusToggle isActive={user.isActive} onToggle={onToggle} userName={user.fullName} />
      </div>

      <div className="mt-4 flex min-w-0 items-center gap-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <Mail className={`h-4 w-4 shrink-0 ${roleStyles[user.role].icon}`} />
        <span className="truncate" dir="ltr">{user.email}</span>
      </div>
      <button type="button" onClick={onOpen} className="mt-4 flex w-full items-center justify-center rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-800">
        عرض الملف الشخصي
      </button>
    </motion.article>
  );
}

function UserDetailsDrawer({ user, onClose, onToggle, onEdit }: {
  user: ManagedUser;
  onClose: () => void;
  onToggle: () => void;
  onEdit: () => void;
}) {
  const reduceMotion = useReducedMotion() ?? false;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <motion.aside
        initial={{ x: reduceMotion ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduceMotion ? 0 : '100%' }}
        transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 280 }}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-details-title"
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#5C4033] to-[#3E2A20] px-6 pb-8 pt-7 text-white sm:px-8">
          <div className="absolute -left-12 -top-20 h-56 w-56 rounded-full bg-amber-400/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl font-black text-white ring-1 ring-white/20 ${roleStyles[user.role].avatar}`}>
                {user.fullName.slice(0, 1)}
              </span>
              <div>
                <p className="mb-1 text-xs font-bold tracking-widest text-amber-300">ملف المستخدم · #{String(user.id).padStart(3, '0')}</p>
                <h2 id="user-details-title" className="text-xl font-black leading-8">{user.fullName}</h2>
                <p className="mt-1 text-sm text-slate-300">{user.organization}</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق تفاصيل المستخدم" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-6 flex flex-wrap items-center gap-2">
            <RoleBadge role={user.role} />
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
              user.isActive ? 'border-emerald-300/30 bg-emerald-400/15 text-emerald-100' : 'border-slate-300/20 bg-white/10 text-slate-200'
            }`}>
              <span className={`h-2 w-2 rounded-full ${user.isActive ? 'bg-emerald-300' : 'bg-slate-400'}`} />
              {user.isActive ? 'الحساب نشط' : 'الحساب غير نشط'}
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-6 p-6 sm:p-8">
          <section>
            <h3 className="mb-3 text-sm font-extrabold text-slate-800">بيانات الحساب</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Mail className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">البريد الإلكتروني</p>
                  <p className="mt-1 truncate text-sm font-bold text-slate-800" dir="ltr">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Building2 className="h-5 w-5" /></span>
                <div>
                  <p className="text-xs text-slate-400">الجهة / المؤسسة</p>
                  <p className="mt-1 text-sm font-bold text-slate-800">{user.organization}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><CalendarDays className="h-5 w-5" /></span>
                <div>
                  <p className="text-xs text-slate-400">معرّف المستخدم</p>
                  <p className="mt-1 text-sm font-bold text-slate-800">USR-{String(user.id).padStart(4, '0')}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-100 p-4">
            <div className="mb-3">
              <h3 className="text-sm font-extrabold text-slate-800">حالة الوصول</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">تحكم في إمكانية وصول هذا الحساب إلى المنصة.</p>
            </div>
            <StatusToggle isActive={user.isActive} onToggle={onToggle} userName={user.fullName} />
          </section>

          <div className="mt-auto flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row">
            <button type="button" onClick={onEdit} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#5C4033] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#3E2A20]">
              <Edit3 className="h-4 w-4" /> تعديل بيانات المستخدم
            </button>
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50">
              إغلاق
            </button>
          </div>
        </div>
      </motion.aside>
    </motion.div>
  );
}

function UserFormDrawer({ user, onClose, onSave }: {
  user: ManagedUser | null;
  onClose: () => void;
  onSave: (values: UserFormValues) => void;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [role, setRole] = useState<UserRole>(user?.role ?? 'engineer');
  const [organization, setOrganization] = useState(user?.organization ?? '');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({ fullName: fullName.trim(), email: email.trim(), role, organization: organization.trim() });
  };

  const inputStyle = 'h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:ring-4 focus:ring-amber-100';

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <motion.aside
        initial={{ x: reduceMotion ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduceMotion ? 0 : '100%' }}
        transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 280 }}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-form-title"
      >
        <div className="bg-gradient-to-br from-[#5C4033] to-[#3E2A20] px-6 py-7 text-white sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-amber-300">
                {user ? <Edit3 className="h-5 w-5" /> : <UserRoundPlus className="h-5 w-5" />}
              </span>
              <h2 id="user-form-title" className="text-2xl font-black">{user ? 'تعديل بيانات المستخدم' : 'إضافة مستخدم جديد'}</h2>
              <p className="mt-2 text-sm text-slate-300">أدخل بيانات الحساب والجهة والدور المناسب.</p>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق نموذج المستخدم" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col p-6 sm:p-8">
          <div className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">الاسم الكامل</span>
              <input required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="مثال: أحمد الخطيب" className={inputStyle} />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">البريد الإلكتروني</span>
              <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@organization.sy" className={inputStyle} dir="ltr" />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">الدور</span>
              <span className="relative block">
                <select value={role} onChange={(event) => setRole(event.target.value as UserRole)} className={`${inputStyle} appearance-none`}>
                  {roleOptions.map((option) => <option key={option} value={option}>{roleLabels[option]}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </span>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">الجهة / المؤسسة</span>
              <input required value={organization} onChange={(event) => setOrganization(event.target.value)} placeholder="مثال: وزارة الإسكان" className={inputStyle} />
            </label>
          </div>

          <div className="mt-auto flex gap-3 border-t border-slate-100 pt-6">
            <button type="submit" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 px-4 py-3 text-sm font-extrabold text-[#5C4033] shadow-md shadow-amber-500/15 transition hover:brightness-105">
              <BadgeCheck className="h-4 w-4" />
              {user ? 'حفظ التعديلات' : 'إضافة المستخدم'}
            </button>
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50">إلغاء</button>
          </div>
        </form>
      </motion.aside>
    </motion.div>
  );
}

export default function UsersPage({ userRole }: UsersPageProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [users, setUsers] = useState<ManagedUser[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | UserRole>('all');
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [formUser, setFormUser] = useState<ManagedUser | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('ar');
    return users.filter((user) => {
      const matchesSearch = !query || [user.fullName, user.email, user.organization].some((value) => value.toLocaleLowerCase('ar').includes(query));
      const matchesRole = filterRole === 'all' || user.role === filterRole;
      return matchesSearch && matchesRole;
    });
  }, [filterRole, searchQuery, users]);

  const activeUsers = users.filter((user) => user.isActive).length;
  const selectedUser = users.find((user) => user.id === selectedUserId) ?? null;

  const toggleUserStatus = (userId: number) => {
    setUsers((current) => current.map((user) => user.id === userId ? { ...user, isActive: !user.isActive } : user));
  };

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
      setUsers((current) => current.map((user) => user.id === formUser.id ? { ...user, ...values } : user));
      setSelectedUserId(formUser.id);
    } else {
      const nextId = Math.max(0, ...users.map((user) => user.id)) + 1;
      setUsers((current) => [{ id: nextId, ...values, isActive: true }, ...current]);
      setSelectedUserId(nextId);
    }
    setIsFormOpen(false);
    setFormUser(null);
  };

  return (
    <MainLayout userRole={userRole}>
      <motion.div
        dir="rtl"
        className="space-y-6 pb-8"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.4 }}
      >
        <motion.header
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#7B5B4A] p-6 text-white shadow-xl shadow-[#5C4033]/10 sm:p-8"
        >
          <div className="pointer-events-none absolute -left-12 -top-24 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold text-amber-300"><Users className="h-4 w-4" /> مساحة إدارة الوصول</p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">إدارة المستخدمين</h1>
              <p className="mt-2 max-w-xl text-sm leading-7 text-slate-300">نظّم حسابات المنصة، راجع الأدوار، وتحكم بحالة الوصول بسهولة.</p>
            </div>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-orange-500 px-5 py-3 text-sm font-extrabold text-[#5C4033] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200"
            >
              <Plus className="h-5 w-5" />
              إضافة مستخدم
            </button>
          </div>
          <div className="relative mt-6 flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 text-amber-300" />
            {users.length} حساب مسجل
            <span className="text-white/30">•</span>
            {activeUsers} حساب نشط
          </div>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.08 }}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          aria-label="البحث وتصفية المستخدمين"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex min-h-12 flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 transition-all duration-200 focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-100">
              <span className="sr-only">ابحث بالاسم أو البريد أو المؤسسة</span>
              <Search className="pointer-events-none absolute right-4 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="ابحث بالاسم أو البريد الإلكتروني أو المؤسسة..."
                className="h-full w-full rounded-xl bg-transparent py-3 pe-11 ps-4 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </label>
            <label className="relative flex min-h-12 min-w-52 items-center rounded-xl border border-slate-200 bg-slate-50 transition-all duration-200 hover:border-slate-300 focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-100">
              <span className="sr-only">تصفية حسب الدور</span>
              <select value={filterRole} onChange={(event) => setFilterRole(event.target.value as 'all' | UserRole)} className="h-12 w-full appearance-none rounded-xl bg-transparent py-2 pe-4 ps-10 text-sm font-bold text-slate-700 outline-none">
                <option value="all">كل الأدوار</option>
                {roleOptions.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            </label>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
            <span>{filteredUsers.length} مستخدم مطابق</span>
            <span>{activeUsers} نشط · {users.length - activeUsers} غير نشط</span>
          </div>
        </motion.section>

        {filteredUsers.length ? (
          <motion.section layout className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3" aria-label="بطاقات المستخدمين">
            <AnimatePresence mode="popLayout" initial={false}>
              {filteredUsers.map((user, index) => (
                <UserCard
                  key={user.id}
                  user={user}
                  index={index}
                  onOpen={() => setSelectedUserId(user.id)}
                  onToggle={() => toggleUserStatus(user.id)}
                  reduceMotion={reduceMotion}
                />
              ))}
            </AnimatePresence>
          </motion.section>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
            <Users className="mx-auto mb-3 h-11 w-11 text-slate-300" />
            <p className="font-bold text-slate-600">لا توجد نتائج مطابقة</p>
            <p className="mt-1 text-sm text-slate-400">جرّب تغيير البحث أو اختيار دور آخر.</p>
          </motion.div>
        )}
      </motion.div>

      <AnimatePresence>
        {selectedUser && (
          <UserDetailsDrawer
            user={selectedUser}
            onClose={() => setSelectedUserId(null)}
            onToggle={() => toggleUserStatus(selectedUser.id)}
            onEdit={() => openEditForm(selectedUser)}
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
    </MainLayout>
  );
}
