import { useState } from 'react';
import { 
  Users, Plus, Search, Edit, Trash2, UserCheck, UserX, 
  Mail, Shield, X, Save 
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface UsersPageProps {
  userRole: UserRole;
}

// بيانات وهمية (سيتم حذفها لاحقاً عند الربط بالـ Backend)
const mockUsers = [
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
};

const roleColors = {
  admin: 'bg-purple-100 text-purple-700',
  gov_employee: 'bg-blue-100 text-blue-700',
  engineer: 'bg-amber-100 text-amber-700',
  field_team: 'bg-green-100 text-green-700',
  donor: 'bg-slate-100 text-slate-700',
};

export default function UsersPage({ userRole }: UsersPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<typeof mockUsers[0] | null>(null);

  const filteredUsers = mockUsers.filter(user => {
    const matchesSearch = user.fullName.includes(searchQuery) || user.email.includes(searchQuery);
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const handleAddUser = () => {
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const handleEditUser = (user: typeof mockUsers[0]) => {
    setEditingUser(user);
    setIsModalOpen(true);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">إدارة المستخدمين</h1>
            <p className="text-slate-500 mt-1">{mockUsers.length} مستخدم مسجل في المنصة</p>
          </div>
          <Button onClick={handleAddUser}>
            <Plus className="h-5 w-5" />
            إضافة مستخدم
          </Button>
        </div>

        <Card>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث بالاسم أو البريد الإلكتروني..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              />
            </div>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-3 py-2.5 border border-slate-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
            >
              <option value="all">كل الأدوار</option>
              <option value="admin">مدير النظام</option>
              <option value="gov_employee">موظف حكومي</option>
              <option value="engineer">مهندس مدني</option>
              <option value="field_team">فريق ميداني</option>
              <option value="donor">جهة مانحة</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-right py-3 px-2 font-medium text-slate-600">المستخدم</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">البريد الإلكتروني</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">الدور</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">الجهة</th>
                  <th className="text-center py-3 px-2 font-medium text-slate-600">الحالة</th>
                  <th className="text-center py-3 px-2 font-medium text-slate-600">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <div className="h-9 w-9 rounded-full bg-[#1B2A4A] flex items-center justify-center text-white text-xs font-bold">
                          {user.fullName.charAt(0)}
                        </div>
                        <span className="font-medium text-slate-800">{user.fullName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-slate-600">{user.email}</td>
                    <td className="py-3 px-2">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${roleColors[user.role as keyof typeof roleColors]}`}>
                        {roleLabels[user.role as keyof typeof roleLabels]}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-600 text-xs">{user.organization}</td>
                    <td className="py-3 px-2 text-center">
                      {user.isActive ? (
                        <span className="inline-flex items-center gap-1 text-green-600 text-xs font-bold">
                          <UserCheck className="h-4 w-4" /> نشط
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-500 text-xs font-bold">
                          <UserX className="h-4 w-4" /> معطل
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center justify-center gap-1">
                        <button 
                          onClick={() => handleEditUser(user)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="تعديل"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button 
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded transition"
                          title="حذف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredUsers.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <Users className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>لا توجد نتائج مطابقة</p>
            </div>
          )}
        </Card>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">
                {editingUser ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  defaultValue={editingUser?.fullName || ''}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                  placeholder="م. أحمد الخطيب"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">البريد الإلكتروني</label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <input
                    type="email"
                    defaultValue={editingUser?.email || ''}
                    className="w-full pr-10 pl-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                    placeholder="ahmed@moe.gov.sy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الدور</label>
                <select
                  defaultValue={editingUser?.role || 'engineer'}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent bg-white"
                >
                  <option value="admin">مدير النظام</option>
                  <option value="gov_employee">موظف حكومي</option>
                  <option value="engineer">مهندس مدني</option>
                  <option value="field_team">فريق ميداني</option>
                  <option value="donor">جهة مانحة</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الجهة / المؤسسة</label>
                <input
                  type="text"
                  defaultValue={editingUser?.organization || ''}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                  placeholder="وزارة الإسكان والتعمير"
                />
              </div>

              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="isActive"
                  defaultChecked={editingUser?.isActive ?? true}
                  className="rounded border-slate-300 text-[#F59E0B] focus:ring-[#F59E0B]" 
                />
                <label htmlFor="isActive" className="text-sm text-slate-700">حساب نشط</label>
              </div>
            </div>

            <div className="flex gap-2 p-6 border-t border-slate-200">
              <Button variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>
                إلغاء
              </Button>
              <Button className="flex-1">
                <Save className="h-5 w-5" />
                {editingUser ? 'حفظ التعديلات' : 'إضافة المستخدم'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}