import { useState } from 'react';
import { 
  Users, FileText, Shield, Clock, Search, Filter, 
  ChevronDown, ChevronLeft, ChevronRight, Activity 
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import type { UserRole } from '../../types/user.types';

interface AuditLogPageProps {
  userRole: UserRole;
}

// بيانات وهمية (سيتم حذفها لاحقاً عند الربط بالـ Backend)
const mockAuditLogs = [
  { id: 1, user: 'أحمد الخطيب', role: 'موظف إدارة النظام', action: 'اعتماد تقييم', entity: 'تقييم #5521', before: 'قيد المراجعة', after: 'معتمد', timestamp: '2026-02-10 14:32:15' },
  { id: 2, user: 'سارة محمود', role: 'مهندس مدني', action: 'رفع صور', entity: 'صور حلب - الجلوم', before: 'لا توجد', after: '2 صورة', timestamp: '2026-02-10 13:45:00' },
  { id: 3, user: 'خالد العلي', role: 'موظف إدارة النظام', action: 'تعديل أسعار', entity: 'أسمنت', before: '80 $', after: '85 $', timestamp: '2026-02-10 11:20:30' },
  { id: 4, user: 'ليلى حسن', role: 'جهة مانحة', action: 'تصدير تقرير', entity: 'تقرير ROI', before: 'لا يوجد', after: 'PDF', timestamp: '2026-02-10 10:15:00' },
  { id: 5, user: 'أحمد الخطيب', role: 'موظف إدارة النظام', action: 'اعتماد خطة أولويات', entity: 'خطة حلب', before: 'مسودة', after: 'معتمدة', timestamp: '2026-02-09 16:50:00' },
  { id: 6, user: 'يوسف إبراهيم', role: 'فريق ميداني', action: 'تحديث مهمة', entity: 'FT-001', before: 'بانتظار التنفيذ', after: 'مكتملة', timestamp: '2026-02-09 15:30:00' },
  { id: 7, user: 'نور الهدى', role: 'مهندس مدني', action: 'تعديل تقييم', entity: 'تقييم #5523', before: 'مدمر', after: 'متضرر كبير', timestamp: '2026-02-09 12:00:00' },
];

export default function AuditLogPage({ userRole }: AuditLogPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('all');

  const filteredLogs = mockAuditLogs.filter(log => {
    const matchesSearch = log.user.includes(searchQuery) || log.entity.includes(searchQuery) || log.action.includes(searchQuery);
    const matchesFilter = filterAction === 'all' || log.action === filterAction;
    return matchesSearch && matchesFilter;
  });

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">سجل التدقيق (Audit Log)</h1>
          <p className="text-slate-500 mt-1">تتبع جميع العمليات الحساسة على المنصة</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">إجمالي العمليات</p>
                <p className="text-3xl font-bold text-slate-800">{mockAuditLogs.length}</p>
              </div>
              <Activity className="h-8 w-8 text-[#F59E0B]" />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">عمليات اليوم</p>
                <p className="text-3xl font-bold text-slate-800">
                  {mockAuditLogs.filter(l => l.timestamp.startsWith('2026-02-10')).length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-blue-500" />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">مستخدمون نشطون</p>
                <p className="text-3xl font-bold text-slate-800">
                  {new Set(mockAuditLogs.map(l => l.user)).size}
                </p>
              </div>
              <Users className="h-8 w-8 text-green-500" />
            </div>
          </Card>
        </div>

        <Card>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث بالمستخدم، الإجراء، أو العنصر..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="px-3 py-2.5 border border-slate-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
              >
                <option value="all">كل الإجراءات</option>
                <option value="اعتماد تقييم">اعتماد تقييم</option>
                <option value="رفع صور">رفع صور</option>
                <option value="تعديل أسعار">تعديل أسعار</option>
                <option value="تصدير تقرير">تصدير تقرير</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-right py-3 px-2 font-medium text-slate-600">المستخدم</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">الدور</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">الإجراء</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">العنصر</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">قبل</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">بعد</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">التاريخ والوقت</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-[#1B2A4A] flex items-center justify-center text-white text-xs font-bold">
                          {log.user.charAt(0)}
                        </div>
                        <span className="font-medium text-slate-800">{log.user}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-slate-600 text-xs">{log.role}</td>
                    <td className="py-3 px-2">
                      <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-700">{log.entity}</td>
                    <td className="py-3 px-2 text-red-600 text-xs">{log.before}</td>
                    <td className="py-3 px-2 text-green-600 text-xs font-bold">{log.after}</td>
                    <td className="py-3 px-2 text-slate-500 text-xs">{log.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredLogs.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <Shield className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>لا توجد سجلات مطابقة</p>
            </div>
          )}

          <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              عرض {filteredLogs.length} من {mockAuditLogs.length} سجل
            </p>
            <div className="flex items-center gap-1">
              <button className="p-1.5 hover:bg-slate-100 rounded-lg transition">
                <ChevronRight className="h-4 w-4 text-slate-500" />
              </button>
              <span className="px-3 py-1 bg-[#F59E0B] text-white rounded-lg text-xs font-bold">1</span>
              <button className="p-1.5 hover:bg-slate-100 rounded-lg transition">
                <ChevronLeft className="h-4 w-4 text-slate-500" />
              </button>
            </div>
          </div>
        </Card>
      </div>
    </MainLayout>
  );
}