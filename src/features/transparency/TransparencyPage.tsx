import { useState } from 'react';
import { Eye, TrendingUp, DollarSign, Users, CheckCircle, Download, Calculator, X } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface TransparencyPageProps {
  userRole: UserRole;
}

// بيانات وهمية (سيتم حذفها لاحقاً عند الربط بالـ Backend)
const mockFundedProjects = [
  { id: 'PRJ-001', name: 'إعادة بناء 200 وحدة سكنية', location: 'حمص - الوعر', budget: 12500000, spent: 7750000, beneficiaries: 45000, roi: 3.6, roiGrade: 'A' as const, progress: 62 },
  { id: 'PRJ-002', name: 'تأهيل مستشفى دوما', location: 'ريف دمشق - دوما', budget: 4800000, spent: 2160000, beneficiaries: 28000, roi: 5.8, roiGrade: 'A' as const, progress: 45 },
  { id: 'PRJ-003', name: 'فتح طريق حلب - دمشق', location: 'حلب', budget: 2100000, spent: 2100000, beneficiaries: 120000, roi: 57.1, roiGrade: 'A' as const, progress: 100 },
  { id: 'PRJ-004', name: 'إعادة بناء مدرسة الجلوم', location: 'حلب - الجلوم', budget: 1200000, spent: 0, beneficiaries: 1500, roi: 1.25, roiGrade: 'C' as const, progress: 15 },
];

const roiGradeColors = {
  A: 'bg-green-500 text-white',
  B: 'bg-amber-500 text-white',
  C: 'bg-slate-400 text-white',
};

export default function TransparencyPage({ userRole }: TransparencyPageProps) {
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [showROIModal, setShowROIModal] = useState(false);

  const totalBudget = mockFundedProjects.reduce((sum, p) => sum + p.budget, 0);
  const totalSpent = mockFundedProjects.reduce((sum, p) => sum + p.spent, 0);
  const totalBeneficiaries = mockFundedProjects.reduce((sum, p) => sum + p.beneficiaries, 0);

  const selectedProjectData = mockFundedProjects.find(p => p.id === selectedProject);

  const calculateROI = (projectId: string) => {
    setSelectedProject(projectId);
    setShowROIModal(true);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">لوحة الشفافية المفتوحة</h1>
          <p className="text-slate-500 mt-1">عرض شفاف للمشاريع الممولة، مع مؤشر العائد على الإعمار (ROI)</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-r-4 border-r-[#F59E0B]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">إجمالي الأموال المخصصة</p>
                <p className="text-3xl font-bold text-slate-800">{(totalBudget / 1000000).toFixed(1)}M $</p>
              </div>
              <DollarSign className="h-8 w-8 text-[#F59E0B]" />
            </div>
          </Card>

          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">إجمالي الأموال المصروفة</p>
                <p className="text-3xl font-bold text-slate-800">{(totalSpent / 1000000).toFixed(1)}M $</p>
                <p className="text-xs text-slate-400 mt-1">
                  {((totalSpent / totalBudget) * 100).toFixed(0)}% من المخصص
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </Card>

          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">إجمالي المستفيدين</p>
                <p className="text-3xl font-bold text-slate-800">{totalBeneficiaries.toLocaleString('en-US')}</p>
                <p className="text-xs text-slate-400 mt-1">شخص</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </Card>
        </div>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-800">المشاريع الممولة</h3>
            <Button variant="ghost" size="sm">
              <Download className="h-4 w-4" />
              تصدير التقرير
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-right py-3 px-2 font-medium text-slate-600">المشروع</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">الموقع</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">الميزانية</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">المصروف</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">المستفيدون</th>
                  <th className="text-center py-3 px-2 font-medium text-slate-600">ROI</th>
                  <th className="text-center py-3 px-2 font-medium text-slate-600">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {mockFundedProjects.map((project) => (
                  <tr key={project.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-2">
                      <p className="font-bold text-slate-800">{project.name}</p>
                      <div className="w-full bg-slate-100 rounded-full h-1 mt-1">
                        <div className="bg-[#F59E0B] h-1 rounded-full" style={{ width: `${project.progress}%` }}></div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-slate-600">{project.location}</td>
                    <td className="py-3 px-2 text-slate-700 font-bold">{(project.budget / 1000000).toFixed(1)}M $</td>
                    <td className="py-3 px-2 text-slate-700">{(project.spent / 1000000).toFixed(2)}M $</td>
                    <td className="py-3 px-2 text-slate-700">{project.beneficiaries.toLocaleString('en-US')}</td>
                    <td className="py-3 px-2 text-center">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${roiGradeColors[project.roiGrade]}`}>
                        {project.roiGrade}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => calculateROI(project.id)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold hover:bg-blue-100 transition mx-auto"
                      >
                        <Calculator className="h-3 w-3" />
                        حساب ROI
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {showROIModal && selectedProjectData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setShowROIModal(false)}
              className="absolute top-4 left-4 p-1 hover:bg-slate-100 rounded"
            >
              <X className="h-5 w-5 text-slate-400" />
            </button>
            
            <div className="text-center mb-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-3">
                <TrendingUp className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800">مؤشر العائد على الإعمار</h3>
              <p className="text-sm text-slate-500">{selectedProjectData.name}</p>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-xs text-slate-500 mb-1">المعادلة المستخدمة</p>
                <p className="text-sm font-mono text-slate-800 text-center">
                  ROI = (المستفيدون ÷ التكلفة) × 100
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-amber-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-slate-500">التكلفة</p>
                  <p className="text-lg font-bold text-amber-600">
                    {(selectedProjectData.budget / 1000000).toFixed(1)}M $
                  </p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-slate-500">المستفيدون</p>
                  <p className="text-lg font-bold text-blue-600">
                    {selectedProjectData.beneficiaries.toLocaleString('en-US')}
                  </p>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                <p className="text-xs text-slate-500 mb-1">النتيجة</p>
                <p className="text-3xl font-bold text-green-600">{selectedProjectData.roi.toFixed(1)}</p>
                <p className="text-xs text-slate-500 mt-1">تصنيف: {selectedProjectData.roiGrade}</p>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <Button variant="ghost" className="flex-1" onClick={() => setShowROIModal(false)}>
                إغلاق
              </Button>
              <Button className="flex-1">
                <Download className="h-4 w-4" />
                تصدير PDF
              </Button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}