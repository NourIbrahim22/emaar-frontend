import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Map, ScanSearch, Calculator, ListOrdered, 
  FolderKanban, FileText, Eye, Settings, LogOut, Users, 
  MapPin, Sparkles, Building2
} from 'lucide-react';
import type { UserRole } from '../../types/user.types';
import { useAuth } from '../../contexts/AuthContext';

const menuItems = [
  { path: '/dashboard', label: 'لوحة التحكم', icon: LayoutDashboard, roles: ['admin', 'gov_employee', 'engineer', 'field_team', 'donor'] },
  { path: '/map', label: 'الخريطة التفاعلية', icon: Map, roles: ['admin', 'gov_employee', 'engineer', 'field_team', 'donor'] },
  { path: '/damage-analysis', label: 'تحليل الأضرار', icon: ScanSearch, roles: ['engineer'] },
  { path: '/costs', label: 'تقدير التكاليف', icon: Calculator, roles: ['gov_employee'] },
  { path: '/priorities', label: 'ترتيب الأولويات', icon: ListOrdered, roles: ['gov_employee'] },
  { path: '/projects', label: 'المشاريع', icon: FolderKanban, roles: ['gov_employee', 'field_team', 'donor'] },
  { path: '/reports', label: 'التقارير', icon: FileText, roles: ['gov_employee', 'donor'] },
  { path: '/transparency', label: 'الشفافية المفتوحة', icon: Eye, roles: ['donor'] },
  { path: '/audit-log', label: 'سجل التدقيق', icon: Users, roles: ['admin', 'gov_employee'] },
  { path: '/settings', label: 'الإعدادات', icon: Settings, roles: ['admin', 'gov_employee'] },
  { path: '/field-tasks', label: 'المهام الميدانية', icon: MapPin, roles: ['field_team'] },
  { path: '/users', label: 'إدارة المستخدمين', icon: Users, roles: ['gov_employee'] },
  { path: '/pending-reviews', label: 'التقييمات المعلقة', icon: ScanSearch, roles: ['engineer'] },
  { path: '/material-prices', label: 'أسعار المواد', icon: Calculator, roles: ['engineer', 'gov_employee'] },
  { path: '/assistant', label: 'المساعد الذكي', icon: Sparkles, roles: ['admin', 'gov_employee', 'engineer', 'field_team', 'donor'] },
];

interface SidebarProps {
  userRole: UserRole;
}

export default function Sidebar({ userRole }: SidebarProps) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  
  const filteredItems = menuItems.filter(item => item.roles.includes(userRole));

  const getRoleLabel = (role: UserRole) => {
    switch(role) {
      case 'admin': return 'مدير النظام (مراقب)';
      case 'gov_employee': return 'موظف حكومي';
      case 'engineer': return 'مهندس مدني';
      case 'field_team': return 'فريق ميداني';
      case 'donor': return 'جهة مانحة';
      default: return '';
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="emaar-sidebar min-h-screen flex flex-col text-white">
      <div className="sidebar-brand flex items-center border-b">
        <div className="sidebar-brand-mark">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="sidebar-brand-copy">
          <strong>إعمار</strong>
          <span>منصة التعافي وإعادة البناء</span>
        </div>
      </div>

      <div className="sidebar-section-label">مساحة العمل</div>
      <nav className="sidebar-nav flex-1 overflow-y-auto">
        {filteredItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `sidebar-link flex items-center gap-3 font-medium transition ${
                isActive
                  ? 'sidebar-link-active'
                  : 'sidebar-link-idle'
              }`
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer border-t">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D97706] font-bold text-white">
            أ
          </div>
          <div>
            <p className="text-sm font-bold">أحمد الخطيب</p>
            <p className="text-xs text-[#A89080]">{getRoleLabel(userRole)}</p>
          </div>
        </div>
        <button 
          onClick={handleLogout}
          className="flex w-full items-center gap-2 text-[#E5D9CC] text-sm hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          تسجيل الخروج
        </button>
      </div>
    </aside>
  );
}