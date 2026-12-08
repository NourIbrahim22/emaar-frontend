import { useState } from 'react';
import { Plus, FolderKanban, MapPin, DollarSign, Clock, ChevronLeft, Search, Calculator } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';
import type { Project } from '../../types/project.types';
import CreateProjectModal from './CreateProjectModal';

interface CostsPageProps {
  userRole: UserRole;
}

const mockProjects: Project[] = [
  {
    id: 'PRJ-001',
    name: 'إعادة بناء 200 وحدة سكنية',
    sector: 'housing',
    pcode: 'SY02',
    regionName: 'حلب - الجلوم',
    status: 'pending_engineer',
    expectedCost: 12500000,
    lowCost: 10800000,
    highCost: 14200000,
    verificationRate: 62,
    roiGrade: 'A',
    createdAt: '2026-02-10',
    createdBy: 'أحمد الخطيب',
  },
  {
    id: 'PRJ-002',
    name: 'تأهيل مستشفى دوما',
    sector: 'health',
    pcode: 'SY14',
    regionName: 'ريف دمشق - دوما',
    status: 'approved',
    expectedCost: 4800000,
    lowCost: 4100000,
    highCost: 5200000,
    verificationRate: 85,
    roiGrade: 'A',
    createdAt: '2026-02-08',
    createdBy: 'أحمد الخطيب',
  },
  {
    id: 'PRJ-003',
    name: 'فتح طريق حلب - دمشق',
    sector: 'infrastructure',
    pcode: 'SY02',
    regionName: 'حلب',
    status: 'completed',
    expectedCost: 2100000,
    lowCost: 1950000,
    highCost: 2300000,
    verificationRate: 100,
    roiGrade: 'B',
    createdAt: '2025-12-15',
    createdBy: 'أحمد الخطيب',
  },
];

const sectorLabels: Record<string, string> = {
  housing: 'سكني',
  health: 'صحي',
  education: 'تعليمي',
  infrastructure: 'بنية تحتية',
};

const statusLabels: Record<string, string> = {
  draft: 'مسودة',
  pending_engineer: 'بانتظار المهندس',
  approved: 'معتمد',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
};

const statusColors: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  pending_engineer: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  in_progress: 'bg-blue-100 text-blue-700',
  completed: 'bg-emerald-100 text-emerald-700',
};

const roiColors: Record<string, string> = {
  A: 'bg-green-500 text-white',
  B: 'bg-amber-500 text-white',
  C: 'bg-slate-400 text-white',
};

export default function CostsPage({ userRole }: CostsPageProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filteredProjects = mockProjects.filter(p => {
    const matchesSearch = p.name.includes(searchQuery) || p.regionName.includes(searchQuery);
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#3E2A20]">تقدير التكاليف والمشاريع</h1>
            <p className="text-[#7B5B4A] mt-1">{mockProjects.length} مشروع — إدارة التكاليف والموازنات</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#D97706] text-white rounded-lg font-bold hover:bg-[#B45309] transition"
          >
            <Plus className="h-5 w-5" />
            إنشاء مشروع جديد
          </motion.button>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#A89080]" />
            <input
              type="text"
              placeholder="ابحث باسم المشروع أو المنطقة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 bg-white border border-[#E5D9CC] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D97706]"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 border border-[#E5D9CC] rounded-lg bg-white text-sm"
          >
            <option value="all">كل الحالات</option>
            <option value="draft">مسودة</option>
            <option value="pending_engineer">بانتظار المهندس</option>
            <option value="approved">معتمد</option>
            <option value="in_progress">قيد التنفيذ</option>
            <option value="completed">مكتمل</option>
          </select>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              whileHover={{ y: -4 }}
            >
              <Link
                to={`/costs/${project.id}`}
                className="block bg-white rounded-xl shadow-sm border border-[#E5D9CC] p-6 hover:shadow-lg hover:border-[#D97706] transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2.5 bg-[#FAF6F0] rounded-lg text-[#D97706]">
                    <FolderKanban className="h-6 w-6" />
                  </div>
                  <div className="flex items-center gap-2">
                    {project.roiGrade && (
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${roiColors[project.roiGrade]}`}>
                        {project.roiGrade}
                      </span>
                    )}
                    <span className={`px-2 py-1 rounded text-xs font-bold ${statusColors[project.status]}`}>
                      {statusLabels[project.status]}
                    </span>
                  </div>
                </div>

                <h3 className="font-bold text-[#3E2A20] text-base mb-2 group-hover:text-[#D97706] transition">
                  {project.name}
                </h3>

                <div className="space-y-2 text-sm text-[#6B5B4A]">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#A89080]" />
                    <span>{project.regionName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-[#A89080]" />
                    <span className="font-bold text-[#D97706]">
                      {project.expectedCost ? `${(project.expectedCost / 1000000).toFixed(1)} مليون $` : 'غير محسوبة'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#A89080]" />
                    <span>{project.createdAt}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E5D9CC] flex items-center justify-between">
                  <span className="text-xs text-[#A89080]">{sectorLabels[project.sector]}</span>
                  <span className="text-xs font-bold text-[#D97706] flex items-center gap-1 group-hover:gap-2 transition-all">
                    عرض التفاصيل
                    <ChevronLeft className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {filteredProjects.length === 0 && (
          <div className="bg-white rounded-xl border border-[#E5D9CC] p-12 text-center">
            <Calculator className="h-12 w-12 text-[#A89080] mx-auto mb-4" />
            <p className="text-lg font-medium text-[#6B5B4A]">لا توجد مشاريع مطابقة</p>
            <p className="text-sm text-[#A89080] mt-1">جرب البحث بكلمات أخرى أو إنشاء مشروع جديد</p>
          </div>
        )}
      </div>

      <CreateProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={(newProject) => {
          console.log('تم إنشاء مشروع:', newProject);
          setIsModalOpen(false);
        }}
      />
    </MainLayout>
  );
}