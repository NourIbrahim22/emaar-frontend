import { useState } from 'react';
import { 
  Calculator, Plus, Search, Edit, TrendingUp, TrendingDown, 
  Calendar, X, Save, History, DollarSign 
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface MaterialPricesPageProps {
  userRole: UserRole;
}

// بيانات وهمية (سيتم حذفها لاحقاً عند الربط بالـ Backend)
const initialPrices = [
  { id: 1, material: 'أسمنت', unit: 'طن', price: 85, previousPrice: 80, source: 'نشرة أسعار محلية', effectiveDate: '2026-02-01', trend: 'up' },
  { id: 2, material: 'حديد تسليح', unit: 'طن', price: 620, previousPrice: 600, source: 'نشرة أسعار محلية', effectiveDate: '2026-02-01', trend: 'up' },
  { id: 3, material: 'رمل', unit: 'م³', price: 12, previousPrice: 12, source: 'مورد محلي', effectiveDate: '2026-01-15', trend: 'stable' },
  { id: 4, material: 'حصى', unit: 'م³', price: 15, previousPrice: 16, source: 'مورد محلي', effectiveDate: '2026-01-15', trend: 'down' },
  { id: 5, material: 'طوب', unit: 'وحدة', price: 0.35, previousPrice: 0.35, source: 'مورد محلي', effectiveDate: '2026-01-10', trend: 'stable' },
  { id: 6, material: 'عمالة', unit: 'ساعة', price: 3.5, previousPrice: 3.2, source: 'وزارة العمل', effectiveDate: '2026-01-01', trend: 'up' },
];

export default function MaterialPricesPage({ userRole }: MaterialPricesPageProps) {
  const [prices, setPrices] = useState(initialPrices);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<typeof initialPrices[0] | null>(null);

  const filteredPrices = prices.filter(p => 
    p.material.includes(searchQuery) || p.source.includes(searchQuery)
  );

  const handleAddPrice = () => {
    setEditingPrice(null);
    setIsModalOpen(true);
  };

  const handleEditPrice = (price: typeof initialPrices[0]) => {
    setEditingPrice(price);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    // سيتم ربطها بالـ API لاحقاً
    alert('تم حفظ السعر بنجاح');
    setIsModalOpen(false);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">إدارة أسعار المواد</h1>
            <p className="text-slate-500 mt-1">تحديث أسعار المواد المحلية المستخدمة في محرك التكاليف</p>
          </div>
          <Button onClick={handleAddPrice}>
            <Plus className="h-5 w-5" />
            إضافة مادة جديدة
          </Button>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
          <Calculator className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-blue-800">كيف تعمل هذه الصفحة؟</p>
            <p className="text-xs text-blue-700 mt-1">
              الأسعار التي تُدخلها هنا تُستخدم مباشرة في حساب التكلفة التقديرية (BOQ). 
              تأكد من تحديثها دورياً لتعكس تقلبات السوق المحلي.
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">إجمالي المواد</p>
                <p className="text-3xl font-bold text-slate-800">{prices.length}</p>
              </div>
              <Calculator className="h-8 w-8 text-[#F59E0B]" />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">مواد ارتفعت</p>
                <p className="text-3xl font-bold text-red-600">
                  {prices.filter(p => p.trend === 'up').length}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-red-500" />
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">مواد انخفضت</p>
                <p className="text-3xl font-bold text-green-600">
                  {prices.filter(p => p.trend === 'down').length}
                </p>
              </div>
              <TrendingDown className="h-8 w-8 text-green-500" />
            </div>
          </Card>
        </div>

        {/* Prices Table */}
        <Card>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث عن مادة أو مصدر..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-right py-3 px-2 font-medium text-slate-600">المادة</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">الوحدة</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">السعر الحالي ($)</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">السعر السابق ($)</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">الاتجاه</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">المصدر</th>
                  <th className="text-right py-3 px-2 font-medium text-slate-600">تاريخ السريان</th>
                  <th className="text-center py-3 px-2 font-medium text-slate-600">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {filteredPrices.map((price) => (
                  <tr key={price.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-2 font-bold text-slate-800">{price.material}</td>
                    <td className="py-3 px-2 text-slate-600">{price.unit}</td>
                    <td className="py-3 px-2 text-slate-800 font-bold">{price.price}</td>
                    <td className="py-3 px-2 text-slate-500">{price.previousPrice}</td>
                    <td className="py-3 px-2">
                      {price.trend === 'up' ? (
                        <span className="inline-flex items-center gap-1 text-red-600 text-xs font-bold">
                          <TrendingUp className="h-4 w-4" /> +{(((price.price - price.previousPrice) / price.previousPrice) * 100).toFixed(1)}%
                        </span>
                      ) : price.trend === 'down' ? (
                        <span className="inline-flex items-center gap-1 text-green-600 text-xs font-bold">
                          <TrendingDown className="h-4 w-4" /> {(((price.price - price.previousPrice) / price.previousPrice) * 100).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">مستقر</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-slate-600 text-xs">{price.source}</td>
                    <td className="py-3 px-2">
                      <span className="inline-flex items-center gap-1 text-slate-600 text-xs">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {price.effectiveDate}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => handleEditPrice(price)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
                        title="تعديل"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredPrices.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <Calculator className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>لا توجد نتائج مطابقة</p>
            </div>
          )}
        </Card>

        {/* Footer Info */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <History className="h-4 w-4" />
          <p>آخر تحديث للأسعار: {new Date().toLocaleDateString('en-US')} — سيتم تسجيل كل تعديل في سجل التدقيق</p>
        </div>
      </div>

      {/* Modal إضافة/تعديل سعر */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">
                {editingPrice ? `تعديل سعر: ${editingPrice.material}` : 'إضافة مادة جديدة'}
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
                <label className="block text-sm font-medium text-slate-700 mb-1">اسم المادة</label>
                <input
                  type="text"
                  defaultValue={editingPrice?.material || ''}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                  placeholder="مثال: أسمنت"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">الوحدة</label>
                  <select
                    defaultValue={editingPrice?.unit || 'طن'}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent bg-white"
                  >
                    <option value="طن">طن</option>
                    <option value="م³">م³</option>
                    <option value="وحدة">وحدة</option>
                    <option value="ساعة">ساعة</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">السعر ($)</label>
                  <div className="relative">
                    <DollarSign className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="number"
                      defaultValue={editingPrice?.price || ''}
                      className="w-full pr-8 pl-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                      placeholder="85"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">المصدر</label>
                <input
                  type="text"
                  defaultValue={editingPrice?.source || ''}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                  placeholder="نشرة أسعار محلية"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ السريان</label>
                <input
                  type="date"
                  defaultValue={editingPrice?.effectiveDate || new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex gap-2 p-6 border-t border-slate-200">
              <Button variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>
                إلغاء
              </Button>
              <Button className="flex-1" onClick={handleSave}>
                <Save className="h-5 w-5" />
                {editingPrice ? 'حفظ التعديلات' : 'إضافة المادة'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}