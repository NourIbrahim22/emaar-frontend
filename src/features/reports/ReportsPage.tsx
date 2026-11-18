import { useState } from 'react';
import { 
  FileText, Download, Plus, Building2, Calculator, ListOrdered, 
  Eye, RefreshCw, X 
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface ReportsPageProps {
  userRole: UserRole;
}

// بيانات وهمية (سيتم حذفها لاحقاً عند الربط بالـ Backend)
const mockReports = [
  { id: 'RPT-001', title: 'تقرير الأضرار الشامل - حلب', type: 'damage', region: 'حلب', date: '2026-02-10', format: 'PDF' },
  { id: 'RPT-002', title: 'تقرير التكاليف - مشروع طريق القدم', type: 'cost', region: 'دمشق', date: '2026-02-08', format: 'Excel' },
  { id: 'RPT-003', title: 'تقرير الأولويات - الربع الأول 2026', type: 'priority', region: 'حمص', date: '2026-02-05', format: 'PDF' },
  { id: 'RPT-004', title: 'تقرير الشفافية - يناير 2026', type: 'transparency', region: 'الكل', date: '2026-02-01', format: 'PDF' },
  { id: 'RPT-005', title: 'تقرير قبل/بعد - حي الجلوم', type: 'before_after', region: 'حلب', date: '2026-01-28', format: 'GeoJSON' },
];

const reportTypeLabels = {
  damage: 'الأضرار',
  cost: 'التكاليف',
  priority: 'الأولويات',
  transparency: 'الشفافية',
  before_after: 'قبل/بعد',
};

const reportTypeIcons = {
  damage: Building2,
  cost: Calculator,
  priority: ListOrdered,
  transparency: Eye,
  before_after: RefreshCw,
};

export default function ReportsPage({ userRole }: ReportsPageProps) {
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedReport, setSelectedReport] = useState<typeof mockReports[0] | null>(null);

  const filteredReports = mockReports.filter(r => 
    filterType === 'all' ? true : r.type === filterType
  );

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">التقارير</h1>
            <p className="text-slate-500 mt-1">إنشاء وتصدير التقارير المخصصة</p>
          </div>
          <Button>
            <Plus className="h-5 w-5" />
            إنشاء تقرير جديد
          </Button>
        </div>

        <div className="flex items-center gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200 w-fit flex-wrap">
          {[
            { key: 'all', label: 'الكل' },
            { key: 'damage', label: 'الأضرار' },
            { key: 'cost', label: 'التكاليف' },
            { key: 'priority', label: 'الأولويات' },
            { key: 'transparency', label: 'الشفافية' },
            { key: 'before_after', label: 'قبل/بعد' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setFilterType(item.key)}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
                filterType === item.key
                  ? 'bg-[#F59E0B] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReports.map((report) => {
            const Icon = reportTypeIcons[report.type as keyof typeof reportTypeIcons];
            return (
              <Card key={report.id} className="hover:shadow-md transition">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2.5 bg-amber-50 rounded-lg text-[#F59E0B]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded">
                    {report.format}
                  </span>
                </div>
                <h3 className="font-bold text-slate-800 text-sm mb-2">{report.title}</h3>
                <div className="space-y-1 text-xs text-slate-500 mb-4">
                  <p>النوع: {reportTypeLabels[report.type as keyof typeof reportTypeLabels]}</p>
                  <p>المنطقة: {report.region}</p>
                  <p>التاريخ: {report.date}</p>
                </div>
                <div className="flex gap-2">
                  <button className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-[#F59E0B] text-white rounded-lg text-sm font-bold hover:bg-[#D97706] transition">
                    <Download className="h-4 w-4" />
                    تحميل
                  </button>
                  <button 
                    onClick={() => setSelectedReport(report)}
                    className="px-3 py-2 border border-slate-300 text-slate-600 rounded-lg text-sm hover:bg-slate-50 transition"
                  >
                    عرض
                  </button>
                </div>
              </Card>
            );
          })}
        </div>

        {filteredReports.length === 0 && (
          <Card className="text-center py-12">
            <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-lg font-medium text-slate-500">لا توجد تقارير في هذه الفئة</p>
          </Card>
        )}
      </div>

      {selectedReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 rounded-lg text-[#F59E0B]">
                  {(() => {
                    const Icon = reportTypeIcons[selectedReport.type as keyof typeof reportTypeIcons];
                    return <Icon className="h-6 w-6" />;
                  })()}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{selectedReport.title}</h2>
                  <p className="text-sm text-slate-500">{selectedReport.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedReport(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 mb-1">النوع</p>
                  <p className="text-sm font-bold text-slate-800">
                    {reportTypeLabels[selectedReport.type as keyof typeof reportTypeLabels]}
                  </p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 mb-1">المنطقة</p>
                  <p className="text-sm font-bold text-slate-800">{selectedReport.region}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 mb-1">التاريخ</p>
                  <p className="text-sm font-bold text-slate-800">{selectedReport.date}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 mb-1">الصيغة</p>
                  <p className="text-sm font-bold text-slate-800">{selectedReport.format}</p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-800 mb-2">ملخص التقرير</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  هذا تقرير {reportTypeLabels[selectedReport.type as keyof typeof reportTypeLabels]} 
                  {' '}يغطي منطقة {selectedReport.region}. يتضمن التقرير تحليلاً مفصلاً للبيانات 
                  والنتائج، مع الرسوم البيانية والجداول الداعمة. يمكن تحميل التقرير بصيغة 
                  {selectedReport.format} للحصول على التفاصيل الكاملة.
                </p>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-xs text-amber-800">
                  💡 ملاحظة: هذا عرض تجريبي (Mock). سيتم ربطه بالتقرير الفعلي عند اكتمال الـ Backend.
                </p>
              </div>
            </div>

            <div className="flex gap-2 p-6 border-t border-slate-200">
              <Button variant="ghost" className="flex-1" onClick={() => setSelectedReport(null)}>
                إغلاق
              </Button>
              <Button className="flex-1">
                <Download className="h-5 w-5" />
                تحميل التقرير
              </Button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}