import { useState } from 'react';
import { 
  CheckCircle, RefreshCw, X, Send, MapPin, FileText, 
  Building2, Users, AlertTriangle, Eye 
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface PendingReviewsPageProps {
  userRole: UserRole;
}

// --- تقارير واردة من موظف الإدارة (تفاصيل المشروع الكاملة) ---
const mockGovReports = [
  { 
    id: 5521, 
    projectName: 'إعادة بناء 200 وحدة سكنية',
    location: 'حي الوعر - حمص', 
    budget: 12500000,
    sector: 'سكني',
    aiClass: 'destroyed', 
    confidence: 0.52, 
    projectDetails: 'إعادة بناء 200 وحدة سكنية متضررة، تشمل الهدم الكامل والبناء الجديد مع توصيلات البنية التحتية.',
    govDate: '2026-02-10 14:30',
    modelVersion: 'damage-siamese@0.3'
  },
  { 
    id: 5522, 
    projectName: 'تأهيل مستشفى دوما',
    location: 'ريف دمشق - دوما', 
    budget: 4800000,
    sector: 'صحي',
    aiClass: 'major', 
    confidence: 0.88, 
    projectDetails: 'تأهيل المستشفى الوطني في دوما بعد الأضرار التي لحقت به.',
    govDate: '2026-02-10 13:15',
    modelVersion: 'damage-siamese@0.3'
  },
];

// --- تقارير واردة من الفريق الميداني (صور درون + ملاحظات) ---
const mockFieldReports = [
  { 
    id: 5524, 
    assetId: 'BLD-004', 
    location: 'حي دوما - ريف دمشق', 
    aiClass: 'no_damage', 
    confidence: 0.92, 
    fieldNotes: 'المبنى سليم، تم التحقق ميدانياً. لا توجد أضرار ظاهرة.',
    droneImages: 3,
    fieldDate: '2026-02-09 11:20',
    fieldTeam: 'فريق دمشق'
  },
  { 
    id: 5525, 
    assetId: 'BLD-005', 
    location: 'حي المدينة - إدلب', 
    aiClass: 'major', 
    confidence: 0.61, 
    fieldNotes: 'المبنى يبدو متضرراً جزئياً وليس كبيراً. السقف متصدع لكن الجدران سليمة.',
    droneImages: 5,
    fieldDate: '2026-02-08 09:10',
    fieldTeam: 'فريق إدلب'
  },
  { 
    id: 5526, 
    assetId: 'BLD-006', 
    location: 'حي الجلوم - حلب', 
    aiClass: 'destroyed', 
    confidence: 0.75, 
    fieldNotes: 'لا يمكن الوصول للموقع بسبب الألغام. لم نتمكن من التحقق.',
    droneImages: 0,
    fieldDate: '2026-02-07 15:30',
    fieldTeam: 'فريق حلب'
  },
];

const damageLabels: Record<string, string> = {
  no_damage: 'سليم',
  minor: 'متضرر طفيف',
  major: 'متضرر كبير',
  destroyed: 'مدمر كلياً',
};

const damageColors: Record<string, string> = {
  no_damage: 'bg-green-100 text-green-700',
  minor: 'bg-amber-100 text-amber-700',
  major: 'bg-orange-100 text-orange-700',
  destroyed: 'bg-red-100 text-red-700',
};

type ModalAction = 'approve' | 'request_modification' | 'reject' | 'reopen' | 'approve_send_gov' | 'reject_reverify';

export default function PendingReviewsPage({ userRole }: PendingReviewsPageProps) {
  const [activeTab, setActiveTab] = useState<'gov' | 'field'>('gov');
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [modalAction, setModalAction] = useState<ModalAction | null>(null);
  const [reason, setReason] = useState('');

  const openModal = (report: any, action: ModalAction) => {
    setSelectedReport(report);
    setModalAction(action);
    setReason('');
  };

  const closeModal = () => {
    setSelectedReport(null);
    setModalAction(null);
    setReason('');
  };

  const handleSubmit = () => {
    // التحقق من وجود سبب عند الحاجة
    const needsReason = ['request_modification', 'reject', 'reopen', 'reject_reverify'].includes(modalAction || '');
    if (needsReason && !reason.trim()) {
      alert('يرجى إدخال السبب');
      return;
    }
    alert(`تم تنفيذ الإجراء: ${modalAction} على ${selectedReport?.id}`);
    closeModal();
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">التقييمات المعلقة</h1>
          <p className="text-slate-500 mt-1">مراجعة التقارير الواردة من موظف الإدارة والفريق الميداني</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200 w-fit">
          <button
            onClick={() => setActiveTab('gov')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition ${
              activeTab === 'gov' ? 'bg-[#F59E0B] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="h-4 w-4" />
            تقارير موظف الإدارة
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'gov' ? 'bg-white/20' : 'bg-slate-200'}`}>
              {mockGovReports.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('field')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition ${
              activeTab === 'field' ? 'bg-[#F59E0B] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="h-4 w-4" />
            تقارير الفريق الميداني
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'field' ? 'bg-white/20' : 'bg-slate-200'}`}>
              {mockFieldReports.length}
            </span>
          </button>
        </div>

        {activeTab === 'gov' && (
          <div className="space-y-4">
            {mockGovReports.map((report) => (
              <Card key={report.id} className="hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{report.projectName}</h3>
                    <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                      <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {report.location}</span>
                      <span>|</span>
                      <span>القطاع: {report.sector}</span>
                      <span>|</span>
                      <span className="font-bold text-amber-600">{(report.budget / 1000000).toFixed(1)}M $</span>
                    </div>
                  </div>
                  <div className="text-left text-xs text-slate-400">
                    <p>{report.govDate}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">تصنيف AI</p>
                    <span className={`px-2 py-1 rounded text-xs font-bold ${damageColors[report.aiClass]}`}>
                      {damageLabels[report.aiClass]}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">درجة الثقة</p>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-100 rounded-full h-1.5">
                        <div className={`h-1.5 rounded-full ${report.confidence < 0.7 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${report.confidence * 100}%` }}></div>
                      </div>
                      <span className={`text-xs font-bold ${report.confidence < 0.7 ? 'text-red-600' : 'text-green-600'}`}>
                        {(report.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">إصدار النموذج</p>
                    <p className="text-xs font-mono text-slate-700">{report.modelVersion}</p>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg mb-4">
                  <p className="text-xs text-slate-500 mb-1 flex items-center gap-1"><FileText className="h-3 w-3" /> تفاصيل المشروع:</p>
                  <p className="text-sm text-slate-700">{report.projectDetails}</p>
                </div>

                <div className="flex gap-2">
                  <button onClick={() => openModal(report, 'approve')} className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700 transition">
                    <CheckCircle className="h-4 w-4" /> موافقة
                  </button>
                  <button onClick={() => openModal(report, 'request_modification')} className="flex items-center gap-1 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-bold hover:bg-amber-700 transition">
                    <AlertTriangle className="h-4 w-4" /> طلب تعديل
                  </button>
                  <button onClick={() => openModal(report, 'reject')} className="flex items-center gap-1 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition">
                    <X className="h-4 w-4" /> رفض
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'field' && (
          <div className="space-y-4">
            {mockFieldReports.map((report) => (
              <Card key={report.id} className="hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">تقييم #{report.id}</h3>
                    <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                      <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {report.location}</span>
                      <span>|</span>
                      <span>{report.fieldTeam}</span>
                      <span>|</span>
                      <span>{report.fieldDate}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-slate-400" />
                    <span className="text-xs text-slate-500">{report.droneImages} صور درون</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">تصنيف AI</p>
                    <span className={`px-2 py-1 rounded text-xs font-bold ${damageColors[report.aiClass]}`}>
                      {damageLabels[report.aiClass]}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">درجة الثقة</p>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-100 rounded-full h-1.5">
                        <div className={`h-1.5 rounded-full ${report.confidence < 0.7 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${report.confidence * 100}%` }}></div>
                      </div>
                      <span className={`text-xs font-bold ${report.confidence < 0.7 ? 'text-red-600' : 'text-green-600'}`}>
                        {(report.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg mb-4">
                  <p className="text-xs text-slate-500 mb-1">ملاحظات الفريق الميداني:</p>
                  <p className="text-sm text-slate-700">{report.fieldNotes}</p>
                </div>

                <div className="flex gap-2">
                  <button onClick={() => openModal(report, 'reopen')} className="flex items-center gap-1 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-bold hover:bg-amber-700 transition">
                    <RefreshCw className="h-4 w-4" /> إعادة فتح
                  </button>
                  <button onClick={() => openModal(report, 'approve_send_gov')} className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700 transition">
                    <CheckCircle className="h-4 w-4" /> اعتماد وإرسال للموظف
                  </button>
                  <button onClick={() => openModal(report, 'reject_reverify')} className="flex items-center gap-1 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition">
                    <X className="h-4 w-4" /> رفض وإعادة تحقق
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {modalAction && selectedReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {modalAction === 'approve' && 'موافقة على التقرير'}
                  {modalAction === 'request_modification' && 'طلب تعديل'}
                  {modalAction === 'reject' && 'رفض التقرير'}
                  {modalAction === 'reopen' && 'إعادة فتح التقييم'}
                  {modalAction === 'approve_send_gov' && 'اعتماد وإرسال للموظف'}
                  {modalAction === 'reject_reverify' && 'رفض وإعادة تحقق'}
                </h2>
                <p className="text-sm text-slate-500">#{selectedReport.id} - {selectedReport.location || selectedReport.projectName}</p>
              </div>
              <button onClick={closeModal} className="p-2 hover:bg-slate-100 rounded-lg transition">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6">
              {['request_modification', 'reject', 'reopen', 'reject_reverify'].includes(modalAction) ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    السبب <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                    placeholder="يرجى إدخال سبب الإجراء..."
                  />
                </div>
              ) : (
                <p className="text-sm text-slate-600">
                  {modalAction === 'approve' 
                    ? 'هل أنت متأكد من الموافقة على هذا التقرير؟ سيتم اعتماده بشكل نهائي.'
                    : 'هل أنت متأكد من اعتماد التقييم وإرساله إلى موظف الإدارة؟'}
                </p>
              )}
            </div>

            <div className="flex gap-2 p-6 border-t border-slate-200">
              <Button variant="ghost" className="flex-1" onClick={closeModal}>إلغاء</Button>
              <Button 
                variant={['reject', 'reject_reverify'].includes(modalAction) ? 'danger' : 'primary'} 
                className="flex-1" 
                onClick={handleSubmit}
              >
                <Send className="h-5 w-5" /> تأكيد
              </Button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}