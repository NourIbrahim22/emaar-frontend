import { type Notice, getNotifications, markNotificationRead } from '../../lib/api';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  CalendarDays,
  ChevronDown,
  Menu,
  Search,
  Settings,
  User,
  LogOut,
  HelpCircle,
  Moon,
  Sun,
  CheckCheck,
  AlertTriangle,
  CheckCircle2,
  Info,
  Command,
} from 'lucide-react';
import GlobalSearch from '../search/GlobalSearch';
import { useAuth } from '../../contexts/AuthContext';

/* ============================================================
   Helpers
   ============================================================ */
const today = new Intl.DateTimeFormat('ar-SY', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date());

const ROUTE_LABEL: Record<string, string> = {
  '/dashboard': 'لوحة التحكم',
  '/map': 'الخريطة التفاعلية',
  '/damage-analysis': 'تحليل الأضرار',
  '/pending-reviews': 'التقارير',
  '/material-prices': 'أسعار المواد',
  '/priorities': 'ترتيب الأولويات',
  '/projects': 'المشاريع',
  '/field-tasks': 'المهام الميدانية',
  '/reports': 'التقارير',
  '/transparency': 'الشفافية المفتوحة',
  '/audit-log': 'سجل التدقيق',
  '/users': 'إدارة المستخدمين',
  '/assistant': 'المساعد الذكي',
};

/* ============================================================
   Mock notifications
   ============================================================ */
type NotifTone = 'success' | 'warning' | 'info';

interface Notification {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: NotifTone;
  unread: boolean;
}

const TONE_STYLES: Record<NotifTone, { bg: string; icon: typeof CheckCircle2 }> = {
  success: { bg: 'bg-[#6B7A4A]/15 text-[#6B7A4A]', icon: CheckCircle2 },
  warning: { bg: 'bg-amber-500/15 text-amber-600', icon: AlertTriangle },
  info: { bg: 'bg-[#4A6372]/15 text-[#4A6372]', icon: Info },
};

/* ============================================================
   Props
   ============================================================ */
interface TopbarProps {
  onNotifications?: (rows: Notice[]) => void;
  onOpenMobileMenu?: () => void;
}

/* ============================================================
   Main
   ============================================================ */
export default function Topbar({ onOpenMobileMenu, onNotifications }: TopbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, displayName, user } = useAuth();

  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  useEffect(() => {
    let active = true;
    getNotifications().then(rows => {
      if (!active) return;
      onNotifications?.(rows);
      setNotifications(rows.map(row => ({
        id: row.id, title: row.notification_type === 'analysis_needed' ? 'طلب تحليل أضرار'
          : row.notification_type === 'damage_report_received' ? 'تقرير أضرار جديد'
          : row.notification_type === 'project_created' ? 'مشروع جديد' : row.notification_type, detail: row.message_content,
        time: new Date(row.created_at).toLocaleString('ar-SY'), unread: !row.is_read,
        tone: /hazard|budget|revision/.test(row.notification_type) ? 'warning'
          : /completed|approved/.test(row.notification_type) ? 'success' : 'info',
      })));
    }).catch(console.error);
    return () => { active = false; };
  }, [notifOpen, onNotifications]);
  const [dark, setDark] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const currentLabel = ROUTE_LABEL[location.pathname] ?? 'الصفحة';

  /* ---------- Ctrl/Cmd + K ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
        setNotifOpen(false);
        setAvatarOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ---------- Click outside ---------- */
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) {
        setAvatarOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  /* ---------- Dark mode ---------- */
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const read = (id: string) => {
    markNotificationRead(id).then(() =>
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: false } : n))
    ).catch(console.error);
  };
  const markAllRead = () => {
    notifications.filter(n => n.unread).forEach(n => read(n.id));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header
        className="topbar sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6"
      >
        {/* ============ RIGHT: Mobile menu + Breadcrumb ============ */}
        <div className="flex min-w-0 items-center gap-3">
          {/* Mobile menu */}
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden grid h-10 w-10 place-items-center rounded-xl text-[#C8B8A8] transition hover:bg-white/10 hover:text-white"
            aria-label="فتح القائمة"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Breadcrumb */}
          <nav
            className="hidden min-w-0 items-center gap-2 text-sm sm:flex"
            aria-label="مسار التنقل"
          >
            <span className="text-[#A89080]">إعمار</span>
            <span className="text-[#A89080]">/</span>
            <motion.span
              key={currentLabel}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="truncate font-bold text-[#FAF3E8]"
            >
              {currentLabel}
            </motion.span>
          </nav>
        </div>

        {/* ============ MIDDLE: Search trigger ============ */}
        <div className="hidden flex-1 justify-center md:flex">
          <button
            onClick={() => setCommandOpen(true)}
            className="group flex w-full max-w-md items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-[#A89080] transition hover:border-[#E8B67A]/40 hover:bg-white/10"
            aria-label="فتح البحث (Ctrl+K)"
          >
            <Search className="h-4 w-4 shrink-0 text-[#C8B8A8] group-hover:text-[#E8B67A]" />
            <span className="flex-1 text-right">ابحث عن أي شيء...</span>
            <kbd className="hidden items-center gap-1 rounded border border-white/10 bg-black/20 px-1.5 py-0.5 text-[10px] font-mono text-[#C8B8A8] sm:flex">
              <Command className="h-3 w-3" />K
            </kbd>
          </button>
        </div>

        {/* Mobile: icon-only search */}
        <button
          onClick={() => setCommandOpen(true)}
          className="md:hidden grid h-10 w-10 place-items-center rounded-xl text-[#C8B8A8] transition hover:bg-white/10 hover:text-white"
          aria-label="بحث"
        >
          <Search className="h-5 w-5" />
        </button>

        {/* ============ LEFT: Actions ============ */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Date */}
          <div className="topbar-meta hidden items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#C8B8A8] lg:flex">
            <CalendarDays className="h-4 w-4 text-[#E8B67A]" />
            <span>{today}</span>
          </div>

          {/* Live sync indicator */}
          <div className="hidden items-center gap-1.5 rounded-full border border-[#6B7A4A]/40 bg-[#6B7A4A]/10 px-2.5 py-1 text-[10px] font-bold text-[#91A66E] xl:flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#91A66E] opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#91A66E]" />
            </span>
            متصل
          </div>

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={`الإشعارات (${unreadCount} غير مقروءة)`}
              aria-expanded={notifOpen}
              className="relative grid h-10 w-10 place-items-center rounded-xl text-[#C8B8A8] transition hover:bg-white/10 hover:text-white"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-0.5 -top-0.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-gradient-to-br from-red-500 to-red-600 px-1 text-[9px] font-bold text-white ring-2 ring-[#2D1B0E]"
                >
                  {unreadCount}
                </motion.span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                  className="absolute left-0 top-full mt-2 w-[min(90vw,380px)] origin-top-left overflow-hidden rounded-2xl border border-[#E5D5BF] bg-[#FAF3E8] shadow-2xl"
                  role="dialog"
                  aria-label="الإشعارات"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-[#E5D5BF] px-4 py-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#2D1B0E]">
                        الإشعارات
                      </h3>
                      <p className="text-[10px] text-[#96754F]">
                        {unreadCount > 0
                          ? `${unreadCount} غير مقروءة`
                          : 'كل شيء مقروء'}
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold text-[#6B3A1F] transition hover:bg-[#E5D5BF]/50"
                      >
                        <CheckCheck className="h-3 w-3" />
                        تعليم الكل
                      </button>
                    )}
                  </div>

                  {/* List */}
                  <div className="notice-list max-h-[340px] overflow-y-auto">
                    {notifications.map((n) => {
                      const T = TONE_STYLES[n.tone];
                      const Icon = T.icon;
                      return (
                        <button
                          type="button"
                          key={n.id}
                          onClick={() => n.unread && read(n.id)}
                          className={`flex gap-3 border-b border-[#E5D5BF]/50 px-4 py-3 transition hover:bg-white/60 ${
                            n.unread ? 'bg-white/40' : ''
                          }`}
                        >
                          <span
                            className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${T.bg}`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span className="truncate text-xs font-bold text-[#2D1B0E]">
                                {n.title}
                              </span>
                              {n.unread && (
                                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B87333]" />
                              )}
                            </span>
                            <span className="block mt-0.5 truncate text-[11px] text-[#6B4A2E]">
                              {n.detail}
                            </span>
                            <span className="block mt-1 text-[10px] text-[#96754F]">
                              {n.time}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Footer */}
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/notifications');
                    }}
                    className="block w-full bg-[#FAF3E8] px-4 py-2.5 text-center text-xs font-bold text-[#6B3A1F] transition hover:bg-[#E5D5BF]/40"
                  >
                    عرض كل الإشعارات
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Divider */}
          <div className="mx-1 h-7 w-px bg-white/10" />

          {/* Avatar dropdown */}
          <div ref={avatarRef} className="relative">
            <button
              onClick={() => setAvatarOpen((v) => !v)}
              className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-white/10"
              aria-expanded={avatarOpen}
              aria-label="قائمة المستخدم"
            >
              <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#B87333] to-[#6B3A1F] text-sm font-bold text-white shadow-md ring-2 ring-white/20">
                {displayName.slice(0, 1)}
              </div>
              <span className="hidden text-xs font-bold text-[#FAF3E8] sm:inline">
                {displayName}
              </span>
              <ChevronDown
                className={`hidden h-4 w-4 text-[#C8B8A8] transition-transform sm:block ${
                  avatarOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {avatarOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                  className="absolute left-0 top-full mt-2 w-64 origin-top-left overflow-hidden rounded-2xl border border-[#E5D5BF] bg-[#FAF3E8] shadow-2xl"
                  role="menu"
                >
                  {/* User info */}
                  <div className="border-b border-[#E5D5BF] bg-gradient-to-br from-[#FAF3E8] to-[#F5E6D3] px-4 py-3">
                    <p className="text-sm font-bold text-[#2D1B0E]">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-[#96754F]">
                      {user?.email}
                    </p>
                  </div>

                  {/* Menu items */}
                  <div className="p-1.5">
                    <MenuItem
                      icon={User}
                      label="الملف الشخصي"
                      onClick={() => {
                        setAvatarOpen(false);
                        navigate('/profile');
                      }}
                    />
                    <MenuItem
                      icon={Settings}
                      label="الإعدادات"
                      onClick={() => {
                        setAvatarOpen(false);
                        navigate('/settings');
                      }}
                    />
                    <MenuItem
                      icon={dark ? Sun : Moon}
                      label={dark ? 'الوضع الفاتح' : 'الوضع الداكن'}
                      onClick={() => setDark((d) => !d)}
                      trailing={
                        <span
                          className={`relative h-4 w-7 rounded-full transition ${
                            dark ? 'bg-[#B87333]' : 'bg-[#E5D5BF]'
                          }`}
                        >
                          <motion.span
                            layout
                            className="absolute top-0.5 h-3 w-3 rounded-full bg-white shadow-sm"
                            style={{ [dark ? 'left' : 'right']: '2px' }}
                          />
                        </span>
                      }
                    />
                    <MenuItem
                      icon={HelpCircle}
                      label="المساعدة والدعم"
                      onClick={() => {
                        setAvatarOpen(false);
                        navigate('/help');
                      }}
                    />
                  </div>

                  <div className="border-t border-[#E5D5BF] p-1.5">
                    <MenuItem
                      icon={LogOut}
                      label="تسجيل الخروج"
                      danger
                      onClick={handleLogout}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* ============ Command Palette ============ */}
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </>
  );
}

/* ============================================================
   Sub: MenuItem
   ============================================================ */
function MenuItem({
  icon: Icon,
  label,
  onClick,
  danger,
  trailing,
}: {
  icon: typeof User;
  label: string;
  onClick: () => void;
  danger?: boolean;
  trailing?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      role="menuitem"
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
        danger
          ? 'text-red-600 hover:bg-red-50'
          : 'text-[#2D1B0E] hover:bg-[#E5D5BF]/50'
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1 text-right">{label}</span>
      {trailing}
    </button>
  );
}

/* ============================================================
   Sub: CommandPalette (اختصار — استبدل GlobalSearch لاحقاً)
   ============================================================ */
function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -20 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed left-1/2 top-[12vh] z-[90] w-[min(92vw,640px)] -translate-x-1/2 overflow-hidden rounded-2xl bg-[#FAF3E8] shadow-2xl ring-1 ring-[#E5D5BF]"
            role="dialog"
            aria-modal="true"
            aria-label="بحث"
          >
            <GlobalSearch onNavigate={onClose} />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}