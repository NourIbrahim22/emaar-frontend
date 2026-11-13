import { useState, useMemo } from 'react';
import { Calculator, FileDown, AlertTriangle, CheckCircle, TrendingUp, Pencil, Save, X } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface CostsPageProps {
  userRole: UserRole;
}

const initialBOQ = [
  { id: 1, material: 'أسمنت', quantity: 1250, unit: 'طن', unitPrice: 85, editable: true },
  { id: 2, material: 'حديد تسليح', quantity: 320, unit: 'طن', unitPrice: 620, editable: true },
  { id: 3, material: 'رمل', quantity: 4500, unit: 'م³', unitPrice: 12, editable: true },
  { id: 4, material: 'حصى', quantity: 3200, unit: 'م³', unitPrice: 15, editable: true },
  { id: 5, material: 'طوب', quantity: 85000, unit: 'وحدة', unitPrice: 0.35, editable: true },
  { id: 6, material: 'عمالة', quantity: 12000, unit: 'ساعة', unitPrice: 3.5, editable: true },
];

export default function CostsPage({ userRole }: CostsPageProps) {
  const [boqItems, setBoqItems] = useState(initialBOQ);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [hasCalculated, setHasCalculated] = useState(false); // حالة الحساب

  const totalCost = useMemo(() => {
    return boqItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  }, [boqItems]);

  const confidenceRate = 0.87;
  const uncertaintyRange = {
    low: totalCost * (1 - (1 - confidenceRate) * 0.5),
    expected: totalCost,
    high: totalCost * (1 + (1 - confidenceRate) * 0.5),
  };

  const verificationRate = 62;
  const unverifiedCost = totalCost * (1 - verificationRate / 100);
  const verifiedCost = totalCost * (verificationRate / 100);

  const beneficiaries = 45000;
  const impactFactor = 1.5;
  const roi = (beneficiaries * impactFactor) / (totalCost / 1000);
  const roiGrade = roi > 100 ? 'A' : roi > 50 ? 'B' : 'C';

  const handleEdit = (id: number, currentPrice: number) => {
    setEditingId(id);
    setEditValue(currentPrice.toString());
  };

  const handleSave = (id: number) => {
    const newPrice = parseFloat(editValue);
    if (isNaN(newPrice) || newPrice < 0) {
      alert('يرجى إدخال سعر صالح');
      return;
    }
    setBoqItems(prev =>
      prev.map(item => item.id === id ? { ...item, unitPrice: newPrice } : item)
    );
    setEditingId(null);
    setEditValue('');
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValue('');
  };

  const handleCalculate = () => {
    setHasCalculated(true);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">تقدير التكاليف والمواد</h1>
          <p className="text-slate-500 mt-1">حساب التكلفة التقديرية بناءً على المساحة ودرجة الضرر وأسعار المواد</p>
        </div>

        <div className="flex justify-end">
          <Button onClick={handleCalculate} disabled={hasCalculated}>
            <Calculator className="h-5 w-5" />
            {hasCalculated ? 'تم الحساب' : 'حساب التكلفة التقديرية'}
          </Button>
        </div>

        {!hasCalculated && (
          <Card className="text-center py-12">
            <Calculator className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-lg font-medium text-slate-500">لم يتم حساب التكلفة بعد</p>
            <p className="text-sm text-slate-400 mt-1">اضغط على زر "حساب التكلفة التقديرية" لعرض النتائج</p>
          </Card>
        )}

        {hasCalculated && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border-r-4 border-r-[#F59E0B]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">التكلفة المتوقعة</p>
                    <p className="text-3xl font-bold text-slate-800">
                      {totalCost.toLocaleString('en-US')} $
                    </p>
                    <p className="text-xs text-slate-400 mt-1">التكلفة الإجمالية للمشروع</p>
                  </div>
                  <Calculator className="h-8 w-8 text-[#F59E0B]" />
                </div>
              </Card>

              <Card>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">نطاق عدم اليقين</p>
                    <div className="space-y-1">
                      <p className="text-xs text-slate-600">
                        <span className="font-bold text-green-600">منخفض:</span> {uncertaintyRange.low.toLocaleString('en-US')} $
                      </p>
                      <p className="text-xs text-slate-600">
                        <span className="font-bold text-[#F59E0B]">متوقع:</span> {uncertaintyRange.expected.toLocaleString('en-US')} $
                      </p>
                      <p className="text-xs text-slate-600">
                        <span className="font-bold text-red-600">مرتفع:</span> {uncertaintyRange.high.toLocaleString('en-US')} $
                      </p>
                    </div>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-slate-400" />
                </div>
              </Card>

              <Card>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">نسبة التحقق الميداني</p>
                    <p className="text-3xl font-bold text-slate-800">{verificationRate}%</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {verifiedCost.toLocaleString('en-US')} $ متحقق منها
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
              </Card>
            </div>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">قائمة الكميات والمواد (BOQ)</h3>
                  <p className="text-xs text-slate-500 mt-1">آخر تحديث للأسعار: 2026-01-15</p>
                </div>
                <Button variant="ghost" size="sm">
                  <FileDown className="h-4 w-4" />
                  تصدير
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-right py-3 px-2 font-medium text-slate-600">المادة</th>
                      <th className="text-right py-3 px-2 font-medium text-slate-600">الكمية</th>
                      <th className="text-right py-3 px-2 font-medium text-slate-600">الوحدة</th>
                      <th className="text-right py-3 px-2 font-medium text-slate-600">سعر الوحدة ($)</th>
                      <th className="text-right py-3 px-2 font-medium text-slate-600">الإجمالي ($)</th>
                      <th className="text-center py-3 px-2 font-medium text-slate-600">إجراء</th>
                    </tr>
                  </thead>
                  <tbody>
                    {boqItems.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-2 text-slate-800 font-medium">{item.material}</td>
                        <td className="py-3 px-2 text-slate-600">{item.quantity.toLocaleString('en-US')}</td>
                        <td className="py-3 px-2 text-slate-600">{item.unit}</td>
                        <td className="py-3 px-2">
                          {editingId === item.id ? (
                            <input
                              type="number"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="w-20 px-2 py-1 border border-[#F59E0B] rounded text-sm"
                              autoFocus
                            />
                          ) : (
                            <span className="text-slate-600">{item.unitPrice}</span>
                          )}
                        </td>
                        <td className="py-3 px-2 text-slate-800 font-bold">
                          {(item.quantity * item.unitPrice).toLocaleString('en-US')}
                        </td>
                        <td className="py-3 px-2 text-center">
                          {editingId === item.id ? (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => handleSave(item.id)}
                                className="p-1 text-green-600 hover:bg-green-50 rounded"
                              >
                                <Save className="h-4 w-4" />
                              </button>
                              <button
                                onClick={handleCancel}
                                className="p-1 text-red-600 hover:bg-red-50 rounded"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleEdit(item.id, item.unitPrice)}
                              className="p-1 text-slate-400 hover:text-[#F59E0B] hover:bg-amber-50 rounded"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-300">
                      <td colSpan={4} className="py-4 px-2 text-left font-bold text-slate-800 text-lg">
                        الإجمالي الكلي
                      </td>
                      <td className="py-4 px-2 text-left font-bold text-[#F59E0B] text-lg">
                        {totalCost.toLocaleString('en-US')} $
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-white border-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-8 w-8 text-blue-600" />
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">مؤشر العائد على الإعمار (ROI)</h3>
                    <p className="text-sm text-slate-500">بناءً على التكلفة وعدد المستفيدين</p>
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-blue-600">{roiGrade}</p>
                  <p className="text-xs text-slate-500">التصنيف</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-blue-200">
                <div>
                  <p className="text-xs text-slate-500">التكلفة</p>
                  <p className="text-sm font-bold text-slate-800">{totalCost.toLocaleString('en-US')} $</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">المستفيدون</p>
                  <p className="text-sm font-bold text-slate-800">{beneficiaries.toLocaleString('en-US')} شخص</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">مؤشر ROI</p>
                  <p className="text-sm font-bold text-blue-600">{roi.toFixed(1)}</p>
                </div>
              </div>
            </Card>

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

            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1">
                <FileDown className="h-5 w-5" />
                تصدير التقرير الكامل
              </Button>
              <Button variant="primary" className="flex-1">
                <CheckCircle className="h-5 w-5" />
                اعتماد التكلفة النهائية
              </Button>
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}