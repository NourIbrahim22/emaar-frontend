import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import {
  LayoutDashboard,
  Map,
  ScanSearch,
  Calculator,
  ListOrdered,
  FolderKanban,
  FileText,
  Eye,
  LogOut,
  Users,
  MapPin,
  Building2,
  ChevronLeft,
  ChevronRight,
  X,
  LogOutIcon,
} from 'lucide-react';
import type { UserRole } from '../../types/user.types';
import { useAuth } from '../../contexts/AuthContext';

/* ============================================================
   Menu — مجموعات منطقية
   ============================================================ */
type MenuItem = {
  path: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
};

type MenuGroup = {
  id: string;
  label: string;
  items: MenuItem[];
};

const menuGroups: MenuGroup[] = [
  {
    id: 'main',
    label: 'مساحة العمل',
    items: [
      {
        path: '/dashboard',
        label: 'لوحة التحكم',
        icon: LayoutDashboard,
        roles: ['admin', 'gov_employee', 'engineer', 'field_team', 'donor'],
      },
      {
        path: '/map',
        label: 'الخريطة التفاعلية',
        icon: Map,
        roles: ['admin', 'gov_employee', 'engineer', 'field_team', 'donor'],
      },
    ],
  },
  {
    id: 'analysis',
    label: 'التحليل والتقييم',
    items: [
      {
        path: '/damage-analysis',
        label: 'تحليل الأضرار',
        icon: ScanSearch,
        roles: ['engineer'],
      },
      {
        path: '/pending-reviews',
        label: 'التقييمات المعلقة',
        icon: ScanSearch,
        roles: ['engineer', 'gov_employee', 'admin', 'field_team'],
      },
      {
        path: '/costs',
        label: 'تقدير التكاليف',
        icon: Calculator,
        roles: ['gov_employee'],
      },
      {
        path: '/material-prices',
        label: 'أسعار المواد',
        icon: Calculator,
        roles: ['engineer', 'gov_employee', 'admin'],
      },
      {
        path: '/priorities',
        label: 'ترتيب الأولويات',
        icon: ListOrdered,
        roles: ['gov_employee'],
      },
    ],
  },
  {
    id: 'projects',
    label: 'المشاريع',
    items: [
      {
        path: '/projects',
        label: 'المشاريع',
        icon: FolderKanban,
        roles: ['gov_employee', 'field_team', 'donor'],
      },
      {
        path: '/field-tasks',
        label: 'المهام الميدانية',
        icon: MapPin,
        roles: ['field_team'],
      },
      {
        path: '/reports',
        label: 'التقارير',
        icon: FileText,
        roles: ['gov_employee'],
      },
      {
        path: '/transparency',
        label: 'الشفافية المفتوحة',
        icon: Eye,
        roles: ['donor'],
      },
    ],
  },
  {
    id: 'admin',
    label: 'الإدارة',
    items: [
      {
        path: '/audit-log',
        label: 'سجل التدقيق',
        icon: Users,
        roles: ['admin', 'gov_employee'],
      },
      {
        path: '/users',
        label: 'إدارة المستخدمين',
        icon: Users,
        roles: ['gov_employee'],
      },
    ],
  },
];

const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'مدير النظام',
  gov_employee: 'موظف حكومي',
  engineer: 'مهندس مدني',
  field_team: 'فريق ميداني',
  donor: 'جهة مانحة',
};

const ROLE_BADGE: Record<UserRole, string> = {
  admin: 'from-[#8B4513] to-[#D2691E]',
  gov_employee: 'from-[#6B3A1F] to-[#B87333]',
  engineer: 'from-[#4A6372] to-[#6B8FA8]',
  field_team: 'from-[#6B7A4A] to-[#8B6F47]',
  donor: 'from-[#8B5A8B] to-[#C4A77D]',
};

/* ============================================================
   Props
   ============================================================ */
interface SidebarProps {
  userRole: UserRole;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}

/* ============================================================
   Sub: NavItem
   ============================================================ */
function NavItem({
  item,
  collapsed,
  shouldReduceMotion,
}: {
  item: MenuItem;
  collapsed: boolean;
  shouldReduceMotion: boolean;
}) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      className={({ isActive }) =>
        `sidebar-link group relative flex items-center gap-3 font-medium transition-colors ${
          isActive ? 'sidebar-link-active' : 'sidebar-link-idle'
        }`
      }
      aria-label={item.label}
      title={collapsed ? item.label : undefined}
    >
      {({ isActive }) => (
        <>
          {/* Active indicator (bar) */}
          {isActive && (
            <motion.span
              layoutId="sidebar-active-bar"
              className="absolute inset-y-1.5 right-0 w-[3px] rounded-full bg-[#E8B67A] shadow-[0_0_10px_#E8B67A]"
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 400, damping: 32 }
              }
            />
          )}

          {/* Icon wrapper */}
          <span
            className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-all duration-300 ${
              isActive
                ? 'bg-[#E8B67A]/20 text-[#E8B67A]'
                : 'text-[#C8B8A8] group-hover:bg-[#E8B67A]/10 group-hover:text-[#E8B67A]'
            }`}
          >
            <Icon className="h-[18px] w-[18px]" />
            {isActive && (
              <motion.span
                layoutId="sidebar-icon-glow"
                className="absolute inset-0 rounded-lg bg-[#E8B67A]/15 blur-md"
                transition={
                  shouldReduceMotion ? { duration: 0 } : { duration: 0.3 }
                }
              />
            )}
          </span>

          {/* Label */}
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="truncate"
            >
              {item.label}
            </motion.span>
          )}

          {/* Tooltip (فقط عند collapsed) */}
          {collapsed && (
            <span
              role="tooltip"
              className="pointer-events-none absolute right-full mr-2 z-50 whitespace-nowrap rounded-md bg-[#1A0F0A] px-2.5 py-1.5 text-xs font-medium text-[#FAF3E8] opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover:opacity-100"
            >
              {item.label}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

/* ============================================================
   Main Component
   ============================================================ */
export default function Sidebar({
  userRole,
  collapsed = false,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const navigate = useNavigate();
  const { logout, displayName } = useAuth();
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleGroups = menuGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => item.roles.includes(userRole)),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <aside
      className={`emaar-sidebar fixed right-0 top-0 z-40 flex h-screen flex-col text-white transition-[width] duration-300 ${
        collapsed ? 'sidebar-compact w-[84px]' : 'w-[272px]'
      }`}
    >
      {/* ========== Brand ========== */}
      <div className="sidebar-brand flex items-center justify-between border-b">
        <div className="flex items-center gap-3">
          <div className="sidebar-brand-mark shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className="sidebar-brand-copy"
            >
              <strong>إعمار</strong>
              <span className="block">منصة التعافي وإعادة البناء</span>
            </motion.div>
          )}
        </div>

        {/* زر الطي (Desktop) */}
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="hidden lg:grid h-8 w-8 place-items-center rounded-lg text-[#C8B8A8] transition hover:bg-white/10 hover:text-white"
            aria-label={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
            title={collapsed ? 'توسيع (Ctrl+B)' : 'طي (Ctrl+B)'}
          >
            {collapsed ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        )}

        {/* زر إغلاق (Mobile) */}
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden grid h-8 w-8 place-items-center rounded-lg text-[#C8B8A8] transition hover:bg-white/10 hover:text-white"
            aria-label="إغلاق القائمة"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* ========== Nav Groups ========== */}
      <nav
        className={`sidebar-nav flex-1 overflow-y-auto ${
          collapsed ? 'px-2' : ''
        }`}
        aria-label="القائمة الرئيسية"
      >
        {visibleGroups.map((group, gi) => (
          <div key={group.id} className={gi > 0 ? 'mt-4' : ''}>
            {!collapsed && (
              <div className="sidebar-section-label">{group.label}</div>
            )}
            {collapsed && gi > 0 && (
              <div className="mx-auto my-3 h-px w-8 bg-white/10" />
            )}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavItem
                  key={item.path}
                  item={item}
                  collapsed={collapsed}
                  shouldReduceMotion={shouldReduceMotion}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* ========== Footer / User ========== */}
      <div
        className={`sidebar-footer border-t ${
          collapsed ? 'flex flex-col items-center gap-2' : ''
        }`}
      >
        {/* Role badge */}
        {!collapsed && (
          <div
            className={`mb-3 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r ${
              ROLE_BADGE[userRole]
            } px-3 py-1.5 text-[10px] font-bold tracking-wide text-white shadow-sm ring-1 ring-white/10`}
          >
            {ROLE_LABEL[userRole]}
          </div>
        )}

        {/* User */}
        <div
          className={`flex items-center gap-3 ${
            collapsed ? 'flex-col' : 'mb-3'
          }`}
        >
          <div
            className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#B87333] to-[#6B3A1F] font-bold text-white shadow-lg ring-2 ring-white/20 ${
              collapsed ? 'h-9 w-9 text-sm' : 'h-10 w-10'
            }`}
            title={collapsed ? displayName : undefined}
          >
            {displayName.slice(0, 1)}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{displayName}</p>
              <p className="truncate text-xs text-[#A89080]">
                {ROLE_LABEL[userRole]}
              </p>
            </div>
          )}
        </div>

        {/* Logout */}
        <button
          onClick={() => setShowLogoutConfirm(true)}
          className={`group flex items-center gap-2 text-[#E5D9CC] transition hover:text-white ${
            collapsed
              ? 'grid h-9 w-9 place-items-center rounded-lg hover:bg-red-500/20 hover:text-red-300'
              : 'w-full text-sm'
          }`}
          title="تسجيل الخروج"
          aria-label="تسجيل الخروج"
        >
          <LogOut className="h-4 w-4 shrink-0 transition group-hover:-translate-x-0.5" />
          {!collapsed && <span>تسجيل الخروج</span>}
        </button>
      </div>

      {/* ========== Logout confirmation modal ========== */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm"
              onClick={() => setShowLogoutConfirm(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="fixed left-1/2 top-1/2 z-[70] w-[min(90vw,380px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-[#FAF3E8] p-6 shadow-2xl ring-1 ring-[#E5D5BF]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="logout-title"
            >
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-red-100 text-red-600">
                <LogOutIcon className="h-6 w-6" />
              </div>
              <h2
                id="logout-title"
                className="mb-2 text-lg font-bold text-[#2D1B0E]"
              >
                تسجيل الخروج؟
              </h2>
              <p className="mb-6 text-sm leading-6 text-[#6B4A2E]">
                هل أنت متأكد من رغبتك في تسجيل الخروج من المنصة؟
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 rounded-lg border border-[#E5D5BF] bg-white px-4 py-2 text-sm font-medium text-[#2D1B0E] transition hover:bg-[#FAF3E8]"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 rounded-lg bg-gradient-to-r from-red-600 to-red-700 px-4 py-2 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
                >
                  خروج
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </aside>
  );
}