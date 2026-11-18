import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  FolderKanban, LayoutGrid, List, Filter, MapPin, 
  DollarSign, Calendar, TrendingUp, ChevronLeft 
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import type { UserRole } from '../../types/user.types';

interface ProjectsPageProps {
  userRole: UserRole;
}

// بيانات وهمية (سيتم حذفها لاحقاً عند الربط بالـ Backend)
const mockProjects = [
  { id: 'PRJ-001', name: 'إعادة بناء 200 وحدة سكنية', location: 'حمص - الوعر', sector: 'housing' as const, status: 'in_progress' as const, budget: 12500000, spent: 7750000, progress: 62, start_date: '2025-09-01', end_date: '2026-06-30', team: ['م. أحمد', 'م. سارة', 'م. خالد'], description: 'إعادة بناء 200 وحدة سكنية متضررة في حي الوعر.', roi_grade: 'A' as const },
  { id: 'PRJ-002', name: 'تأهيل مستشفى دوما', location: 'ريف دمشق - دوما', sector: 'health' as const, status: 'in_progress' as const, budget: 4800000, spent: 2160000, progress: 45, start_date: '2025-11-01', end_date: '2026-05-31', team: ['م. ليلى', 'م. عمر'], description: 'تأهيل المستشفى الوطني في دوما بعد الأضرار.', roi_grade: 'A' as const },
  { id: 'PRJ-003', name: 'فتح طريق حلب - دمشق', location: 'حلب', sector: 'infrastructure' as const, status: 'completed' as const, budget: 2100000, spent: 2100000, progress: 100, start_date: '2025-06-01', end_date: '2025-12-15', team: ['م. يوسف'], description: 'إعادة فتح الطريق الدولي بين حلب ودمشق.', roi_grade: 'B' as const },
  { id: 'PRJ-004', name: 'إعادة بناء مدرسة الجلوم', location: 'حلب - الجلوم', sector: 'education' as const, status: 'planning' as const, budget: 1200000, spent: 0, progress: 15, start_date: '2026-03-01', end_date: '2026-09-30', team: ['م. رنا'], description: 'إعادة بناء مدرسة الجلوم الابتدائية.', roi_grade: 'B' as const },
  { id: 'PRJ-005', name: 'ترميم شبكة مياه القدم', location: 'دمشق - القدم', sector: 'infrastructure' as const, status: 'planning' as const, budget: 850000, spent: 0, progress: 8, start_date: '2026-02-15', end_date: '2026-07-31', team: ['م. سامر'], description: 'ترميم شبكة المياه الرئيسية في حي القدم.', roi_grade: 'C' as const },
];

const statusLabels = {
  planning: 'تخطيط',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
};

const statusColors = {
  planning: 'bg-slate-100 text-slate-700 border-slate-200',
  in_progress: 'bg-amber-100 text-amber-700 border-amber-200',
  completed: 'bg-green-100 text-green-700 border-green-200',
};

const sectorLabels = {
  housing: 'سكني',
  health: 'صحي',
  education: 'تعليمي',
  infrastructure: 'بنية تحتية',
};

const roiColors = {
  A: 'bg-green-500 text-white',
  B: 'bg-amber-500 text-white',
  C: 'bg-slate-400 text-white',
};

export default function ProjectsPage({ userRole }: ProjectsPageProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [filterStatus, setFilterStatus] = useState<'all' | 'planning' | 'in_progress' | 'completed'>('all');

  const filteredProjects = mockProjects.filter(p => 
    filterStatus === 'all' ? true : p.status === filterStatus
  );

  const columns = ['planning', 'in_progress', 'completed'] as const;

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">إدارة المشاريع</h1>
            <p className="text-slate-500 mt-1">{mockProjects.length} مشروع — إجمالي الميزانية: 21.6 مليون $</p>
          </div>
          <div className="flex items-center gap-2">
            {/* View Toggle */}
            <div className="flex bg-white rounded-lg border border-slate-200 p-1">
              <button
                onClick={() => setViewMode('kanban')}
                className={`p-2 rounded ${viewMode === 'kanban' ? 'bg-[#F59E0B] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded ${viewMode === 'list' ? 'bg-[#F59E0B] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            {userRole === 'gov_employee' && (
              <button className="px-4 py-2 bg-[#F59E0B] text-white rounded-lg font-bold hover:bg-[#D97706] transition">
                + مشروع جديد
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200 w-fit">
          {[
            { key: 'all', label: 'الكل' },
            { key: 'planning', label: 'تخطيط' },
            { key: 'in_progress', label: 'قيد التنفيذ' },
            { key: 'completed', label: 'مكتمل' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setFilterStatus(item.key as any)}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
                filterStatus === item.key
                  ? 'bg-[#F59E0B] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {viewMode === 'kanban' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {columns.map((status) => {
              const columnProjects = filteredProjects.filter(p => p.status === status);
              return (
                <div key={status} className="space-y-3">
                  <div className={`px-4 py-2 rounded-lg font-bold text-sm ${statusColors[status]}`}>
                    {statusLabels[status]} ({columnProjects.length})
                  </div>
                  {columnProjects.map((project) => (
                    <Link key={project.id} to={`/projects/${project.id}`}>
                      <Card className="hover:shadow-md transition cursor-pointer">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold text-slate-800 text-sm">{project.name}</h4>
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${roiColors[project.roi_grade || 'C']}`}>
                            {project.roi_grade}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-500 mb-2">
                          <MapPin className="h-3 w-3" />
                          {project.location}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-amber-600 font-bold mb-3">
                          <DollarSign className="h-3 w-3" />
                          {(project.budget / 1000000).toFixed(1)} مليون $
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5">
                          <div className="bg-[#F59E0B] h-1.5 rounded-full" style={{ width: `${project.progress}%` }}></div>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">{project.progress}% مكتمل</p>
                      </Card>
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {viewMode === 'list' && (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-right py-3 px-2 font-medium text-slate-600">المشروع</th>
                    <th className="text-right py-3 px-2 font-medium text-slate-600">الموقع</th>
                    <th className="text-right py-3 px-2 font-medium text-slate-600">القطاع</th>
                    <th className="text-right py-3 px-2 font-medium text-slate-600">الميزانية</th>
                    <th className="text-right py-3 px-2 font-medium text-slate-600">التقدم</th>
                    <th className="text-right py-3 px-2 font-medium text-slate-600">الحالة</th>
                    <th className="text-center py-3 px-2 font-medium text-slate-600">ROI</th>
                    <th className="text-center py-3 px-2 font-medium text-slate-600">إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((project) => (
                    <tr key={project.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-2 font-bold text-slate-800">{project.name}</td>
                      <td className="py-3 px-2 text-slate-600">{project.location}</td>
                      <td className="py-3 px-2 text-slate-600">{sectorLabels[project.sector]}</td>
                      <td className="py-3 px-2 text-amber-600 font-bold">{(project.budget / 1000000).toFixed(1)}M $</td>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 rounded-full h-1.5 min-w-[60px]">
                            <div className="bg-[#F59E0B] h-1.5 rounded-full" style={{ width: `${project.progress}%` }}></div>
                          </div>
                          <span className="text-xs text-slate-500">{project.progress}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${statusColors[project.status]}`}>
                          {statusLabels[project.status]}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${roiColors[project.roi_grade || 'C']}`}>
                          {project.roi_grade}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <Link to={`/projects/${project.id}`} className="text-[#F59E0B] hover:text-[#D97706] font-bold text-xs">
                          عرض
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}