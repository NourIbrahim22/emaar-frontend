import { useState } from 'react';
import { MapPin, Clock, AlertTriangle, ChevronLeft, CheckCircle, Filter } from 'lucide-react';
import { Link } from 'react-router-dom';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import type { UserRole } from '../../types/user.types';

interface FieldTasksPageProps {
  userRole: UserRole;
}

// بيانات وهمية (سيتم حذفها لاحقاً عند الربط بالـ Backend)
const mockTasks = [
  { id: 'FT-001', assessment_id: '5521', location: 'حي الجلوم - حلب', coordinates: { lat: 36.21, lng: 37.14 }, reason: 'درجة الثقة منخفضة (52%)', priority: 'high' as const, status: 'pending' as const, due_date: '2026-02-15', assigned_to: 'فريق حلب', created_at: '2026-02-10' },
  { id: 'FT-002', assessment_id: '5522', location: 'حي القدم - دمشق', coordinates: { lat: 33.5, lng: 36.3 }, reason: 'تنازع بين الأصناف', priority: 'medium' as const, status: 'in_progress' as const, due_date: '2026-02-14', assigned_to: 'فريق دمشق', created_at: '2026-02-09' },
  { id: 'FT-003', assessment_id: '5523', location: 'حي الوعر - حمص', coordinates: { lat: 34.7, lng: 36.7 }, reason: 'شك يدوي من المهندس', priority: 'low' as const, status: 'completed' as const, due_date: '2026-02-10', assigned_to: 'فريق حمص', created_at: '2026-02-05' },
];

const priorityColors = {
  high: 'bg-red-100 text-red-700 border-red-200',
  medium: 'bg-amber-100 text-amber-700 border-amber-200',
  low: 'bg-green-100 text-green-700 border-green-200',
};

const priorityLabels = {
  high: 'عاجلة',
  medium: 'متوسطة',
  low: 'عادية',
};

const statusColors = {
  pending: 'bg-slate-100 text-slate-700',
  in_progress: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
};

const statusLabels = {
  pending: 'بانتظار التنفيذ',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتملة',
};

export default function FieldTasksPage({ userRole }: FieldTasksPageProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');

  const filteredTasks = mockTasks.filter(task => 
    filter === 'all' ? true : task.status === filter
  );

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">المهام الميدانية</h1>
          <p className="text-slate-500 mt-1">قائمة المهام المخصصة لك للتحقق من تقييمات الذكاء الاصطناعي</p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200 w-fit">
          {[
            { key: 'all', label: 'الكل', icon: Filter },
            { key: 'pending', label: 'بانتظار التنفيذ', icon: Clock },
            { key: 'in_progress', label: 'قيد التنفيذ', icon: AlertTriangle },
            { key: 'completed', label: 'مكتملة', icon: CheckCircle },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setFilter(item.key as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition ${
                filter === item.key
                  ? 'bg-[#F59E0B] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </div>

        {/* Tasks List */}
        <div className="space-y-4">
          {filteredTasks.map((task) => (
            <Card key={task.id} className="hover:shadow-md transition">
              <div className="flex items-start gap-4">
                {/* Priority Indicator */}
                <div className={`px-3 py-1 rounded-full text-xs font-bold border ${priorityColors[task.priority]}`}>
                  {priorityLabels[task.priority]}
                </div>

                {/* Task Info */}
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">{task.location}</h3>
                      <p className="text-sm text-slate-500 mt-1">
                        <span className="font-medium">سبب التحقق:</span> {task.reason}
                      </p>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[task.status]}`}>
                      {statusLabels[task.status]}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mt-3 text-sm text-slate-600">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <span>{task.coordinates.lat}, {task.coordinates.lng}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <span>الموعد النهائي: {task.due_date}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <Link 
                      to={`/field-tasks/${task.id}`}
                      className="flex items-center gap-1 px-4 py-2 bg-[#F59E0B] text-white rounded-lg text-sm font-bold hover:bg-[#D97706] transition"
                    >
                      عرض التفاصيل
                      <ChevronLeft className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          ))}
          {filteredTasks.length === 0 && (
            <Card className="text-center py-12 text-slate-500">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
              <p className="text-lg font-medium">لا توجد مهام في هذه الفئة</p>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  );
}