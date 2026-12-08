import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight, MapPin, Calculator, Send, CheckCircle,
  AlertTriangle, FileDown, Edit3, Save, X, TrendingUp, Clock
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface ProjectDetailsPageProps {
  userRole: UserRole;
}

const mockProject = {
  id: 'PRJ-001',
  name: 'إعادة بناء 200 وحدة سكنية',
  sector: 'سكني',
  regionName: 'حلب - الجلوم',
  pcode: 'SY02',
  status: 'pending_engineer',
  createdAt: '2026-02-10',
  createdBy: 'أحمد الخطيب',
};

const initialBOQ = [
  { id: 1, material: 'أسمنت', quantity: 1250, unit: 'طن', unitPrice: 85 },
  { id: 2, material: 'حديد تسليح', quantity: 320, unit: 'طن', unitPrice: 620 },
  { id: 3, material: 'رمل', quantity: 4500, unit: 'م³', unitPrice: 12 },
  { id: 4, material: 'حصى', quantity: 3200, unit: 'م³', unitPrice: 15 },
  { id: 5, material: 'طوب', quantity: 85000, unit: 'وحدة', unitPrice: 0.35 },
  { id: 6, material: 'عمالة', quantity: 12000, unit: 'ساعة', unitPrice: 3.5 },
];

export default function ProjectDetailsPage({ userRole }: ProjectDetailsPageProps) {
  const { id } = useParams();
  const [boqItems, setBoqItems] = useState(initialBOQ);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [hasCalculated, setHasCalculated] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const totalBOQ = boqItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  const confidenceRate = 0.87;
  const totalCost = totalBOQ;
  const uncertainty = {
    low: totalCost * (1 - (1 - confidenceRate) * 0.5),
    expected: totalCost,
    high: totalCost * (1 + (1 - confidenceRate) * 0.5),
  };
  const verificationRate = 62;
  const beneficiaries = 45000;
  const roi = (beneficiaries * 1.5) / (totalCost / 1000);
  const roiGrade = roi > 100 ? 'A' : roi > 50 ? 'B' : 'C';

  const handleEdit = (itemId: number, currentPrice: number) => {
    setEditingId(itemId);
    setEditValue(currentPrice.toString());
  };

  const handleSave = (itemId: number) => {
    const newPrice = parseFloat(editValue);
    if (isNaN(newPrice) || newPrice < 0) return;
    setBoqItems(prev =>
      prev.map(item => item.id === itemId ? { ...item, unitPrice: newPrice } : item)
    );
    setEditingId(null);
  };

  const handleCalculate = () => {
    setIsCalculating(true);
    setTimeout(() => {
      setIsCalculating(false);
      setHasCalculated(true);
    }, 1500);
  };

  const handleSendToEngineer = () => {
    setIsSent(true);
    setTimeout(() => setIsSent(false), 3000);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link to="/costs" className="p-2 hover:bg-[#FAF6F0] rounded-lg transition">
            <ArrowRight className="h-5 w-5 text-[#6B5B4A]" />
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-[#3E2A20]">{mockProject.name}</h1>
            <div className="flex items-center gap-4 mt-1 text-sm text-[#6B5B4A]">
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {mockProject.regionName}
              </span>
              <span>•</span>
              <span>{mockProject.sector}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {mockProject.createdAt}
              </span>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
            بانتظار المهندس
          </span>
        </div>

        {/* BOQ Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-xl shadow-sm border border-[#E5D9CC] p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#3E2A20]">جدول الكميات والمواد (BOQ)</h2>
              <p className="text-xs text-[#A89080] mt-1">يمكنك تعديل أسعار الوحدات قبل حساب التكلفة</p>
            </div>
            <motion.button
              onClick={handleCalculate}
              disabled={isCalculating}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#D97706] text-white rounded-lg font-bold hover:bg-[#B45309] transition disabled:opacity-50"
            >
              <Calculator className="h-5 w-5" />
              {isCalculating ? 'جاري الحساب...' : 'حساب التكلفة التقديرية'}
            </motion.button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5D9CC]">
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">المادة</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">الكمية</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">الوحدة</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">سعر الوحدة ($)</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">الإجمالي ($)</th>
                  <th className="text-center py-3 px-2 font-medium text-[#6B5B4A]">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {boqItems.map((item) => (
                  <tr key={item.id} className="border-b border-[#F5EFE7] hover:bg-[#FAF6F0]">
                    <td className="py-3 px-2 font-bold text-[#3E2A20]">{item.material}</td>
                    <td className="py-3 px-2 text-[#6B5B4A]">{item.quantity.toLocaleString('en-US')}</td>
                    <td className="py-3 px-2 text-[#6B5B4A]">{item.unit}</td>
                    <td className="py-3 px-2">
                      {editingId === item.id ? (
                        <input
                          type="number"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-24 px-2 py-1 border border-[#D97706] rounded text-sm focus:outline-none"
                          autoFocus
                        />
                      ) : (
                        <span className="text-[#6B5B4A]">{item.unitPrice}</span>
                      )}
                    </td>
                    <td className="py-3 px-2 font-bold text-[#D97706]">
                      {(item.quantity * item.unitPrice).toLocaleString('en-US')}
                    </td>
                    <td className="py-3 px-2 text-center">
                      {editingId === item.id ? (
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => handleSave(item.id)} className="p-1 text-green-600 hover:bg-green-50 rounded">
                            <Save className="h-4 w-4" />
                          </button>
                          <button onClick={() => setEditingId(null)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => handleEdit(item.id, item.unitPrice)} className="p-1 text-[#6B5B4A] hover:text-[#D97706] hover:bg-[#FAF6F0] rounded">
                          <Edit3 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#E5D9CC]">
                  <td colSpan={4} className="py-4 px-2 text-left font-bold text-[#3E2A20] text-lg">
                    الإجمالي الكلي
                  </td>
                  <td className="py-4 px-2 text-left font-bold text-[#D97706] text-lg">
                    {totalBOQ.toLocaleString('en-US')} $
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </motion.div>

        {/* Results Section */}
        <AnimatePresence>
          {hasCalculated && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl shadow-sm border-r-4 border-r-[#D97706] border border-[#E5D9CC] p-6">
                  <p className="text-sm text-[#6B5B4A] mb-1">التكلفة المتوقعة</p>
                  <p className="text-3xl font-bold text-[#3E2A20]">
                    {uncertainty.expected.toLocaleString('en-US')} $
                  </p>
                  <p className="text-xs text-[#A89080] mt-1">التكلفة الإجمالية للمشروع</p>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-[#E5D9CC] p-6">
                  <p className="text-sm text-[#6B5B4A] mb-1">نطاق عدم اليقين</p>
                  <div className="space-y-1">
                    <p className="text-xs text-[#6B5B4A]">
                      <span className="font-bold text-green-600">منخفض:</span> {uncertainty.low.toLocaleString('en-US')} $
                    </p>
                    <p className="text-xs text-[#6B5B4A]">
                      <span className="font-bold text-[#D97706]">متوقع:</span> {uncertainty.expected.toLocaleString('en-US')} $
                    </p>
                    <p className="text-xs text-[#6B5B4A]">
                      <span className="font-bold text-red-600">مرتفع:</span> {uncertainty.high.toLocaleString('en-US')} $
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-[#E5D9CC] p-6">
                  <p className="text-sm text-[#6B5B4A] mb-1">نسبة التحقق الميداني</p>
                  <p className="text-3xl font-bold text-[#3E2A20]">{verificationRate}%</p>
                  <p className="text-xs text-[#A89080] mt-1">
                    {((uncertainty.expected * verificationRate) / 100).toLocaleString('en-US')} $ متحقق منها
                  </p>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-200 rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-8 w-8 text-blue-600" />
                    <div>
                      <h3 className="text-lg font-bold text-[#3E2A20]">مؤشر العائد على الإعمار (ROI)</h3>
                      <p className="text-sm text-[#6B5B4A]">بناءً على التكلفة وعدد المستفيدين</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-blue-600">{roiGrade}</p>
                    <p className="text-xs text-[#6B5B4A]">التصنيف</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-blue-200">
                  <div>
                    <p className="text-xs text-[#6B5B4A]">التكلفة</p>
                    <p className="text-sm font-bold text-[#3E2A20]">{uncertainty.expected.toLocaleString('en-US')} $</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#6B5B4A]">المستفيدون</p>
                    <p className="text-sm font-bold text-[#3E2A20]">{beneficiaries.toLocaleString('en-US')} شخص</p>
                  </div>
                 
                </div>
              </div>

              {verificationRate < 80 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-amber-800 text-sm">تنبيه: نسبة التحقق الميداني منخفضة</p>
                    <p className="text-xs text-amber-700 mt-1">
                      {100 - verificationRate}% من التقييمات المستخدمة في حساب التكلفة لم يتم التحقق منها ميدانياً بعد.
                      التكلفة الفعلية قد تختلف بنسبة ±15%.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 border border-[#E5D9CC] text-[#6B5B4A] rounded-lg font-bold hover:bg-[#FAF6F0] transition">
                  <FileDown className="h-5 w-5" />
                  تصدير التقرير
                </button>
                <motion.button
                  onClick={handleSendToEngineer}
                  disabled={isSent}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-[#D97706] text-white rounded-lg font-bold hover:bg-[#B45309] transition disabled:opacity-50"
                >
                  {isSent ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                      className="flex items-center gap-2"
                    >
                      <CheckCircle className="h-5 w-5" />
                      تم الإرسال للمهندس
                    </motion.div>
                  ) : (
                    <>
                      <Send className="h-5 w-5" />
                      إرسال للمهندس المدني
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}