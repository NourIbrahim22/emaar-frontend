import { useState } from 'react';
import {
  Calculator, Plus, Search, Edit, TrendingUp, TrendingDown,
  Calendar, X, Save, History, DollarSign, Package, Lock, Eye,
  BarChart3, ArrowUpRight, ArrowDownRight, Minus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import type { UserRole } from '../../types/user.types';

interface MaterialPricesPageProps {
  userRole: UserRole;
}

interface Material {
  id: number;
  material: string;
  unit: string;
  price: number;
  previousPrice: number;
  source: string;
  effectiveDate: string;
  stock: number;
  trend: 'up' | 'down' | 'stable';
  history: number[]; // لتطور السعر (Sparkline)
}

const initialPrices: Material[] = [
  { id: 1, material: 'أسمنت', unit: 'طن', price: 85, previousPrice: 80, source: 'نشرة أسعار محلية', effectiveDate: '2026-02-01', stock: 1250, trend: 'up', history: [70, 72, 75, 78, 80, 85] },
  { id: 2, material: 'حديد تسليح', unit: 'طن', price: 620, previousPrice: 600, source: 'نشرة أسعار محلية', effectiveDate: '2026-02-01', stock: 320, trend: 'up', history: [580, 590, 595, 600, 610, 620] },
  { id: 3, material: 'رمل', unit: 'م³', price: 12, previousPrice: 12, source: 'مورد محلي', effectiveDate: '2026-01-15', stock: 4500, trend: 'stable', history: [12, 12, 12, 12, 12, 12] },
  { id: 4, material: 'حصى', unit: 'م³', price: 15, previousPrice: 16, source: 'مورد محلي', effectiveDate: '2026-01-15', stock: 3200, trend: 'down', history: [18, 17, 16.5, 16, 15.5, 15] },
  { id: 5, material: 'طوب', unit: 'وحدة', price: 0.35, previousPrice: 0.35, source: 'مورد محلي', effectiveDate: '2026-01-10', stock: 85000, trend: 'stable', history: [0.35, 0.35, 0.35, 0.35, 0.35, 0.35] },
  { id: 6, material: 'عمالة', unit: 'ساعة', price: 3.5, previousPrice: 3.2, source: 'وزارة العمل', effectiveDate: '2026-01-01', stock: 12000, trend: 'up', history: [3, 3.1, 3.2, 3.3, 3.4, 3.5] },
];

// دالة لرسم Sparkline بسيط باستخدام SVG
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const width = 100;
  const height = 30;
  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function MaterialPricesPage({ userRole }: MaterialPricesPageProps) {
  const [prices, setPrices] = useState<Material[]>(initialPrices);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<Material | null>(null);
  const [filterTrend, setFilterTrend] = useState<'all' | 'up' | 'down' | 'stable'>('all');

  const canEdit = userRole === 'engineer';

  const filteredPrices = prices.filter(p => {
    const matchesSearch = p.material.includes(searchQuery) || p.source.includes(searchQuery);
    const matchesTrend = filterTrend === 'all' || p.trend === filterTrend;
    return matchesSearch && matchesTrend;
  });

  const totalStockValue = prices.reduce((sum, p) => sum + p.price * p.stock, 0);
  const upCount = prices.filter(p => p.trend === 'up').length;
  const downCount = prices.filter(p => p.trend === 'down').length;

  const handleAddPrice = () => {
    setEditingPrice(null);
    setIsModalOpen(true);
  };

  const handleEditPrice = (price: Material) => {
    if (!canEdit) return;
    setEditingPrice(price);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    alert('تم حفظ السعر بنجاح');
    setIsModalOpen(false);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold text-[#3E2A20]">أسعار المواد</h1>
            <p className="text-[#7B5B4A] mt-1">
              {canEdit
                ? 'تحديث أسعار المواد المحلية المستخدمة في محرك التكاليف'
                : 'عرض أسعار المواد المحلية (قراءة فقط)'}
            </p>
          </div>
          {canEdit ? (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAddPrice}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#D97706] text-white rounded-lg font-bold hover:bg-[#B45309] transition shadow-sm"
            >
              <Plus className="h-5 w-5" />
              إضافة مادة جديدة
            </motion.button>
          ) : (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-600 rounded-lg font-bold">
              <Lock className="h-5 w-5" />
              وضع القراءة فقط
            </div>
          )}
        </motion.div>

        {/* Info Banner */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className={`border rounded-lg p-4 flex items-start gap-3 ${
            canEdit ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-slate-200'
          }`}
        >
          {canEdit ? (
            <Calculator className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          ) : (
            <Eye className="h-5 w-5 text-slate-600 flex-shrink-0 mt-0.5" />
          )}
          <div>
            <p className={`text-sm font-bold ${canEdit ? 'text-blue-800' : 'text-slate-800'}`}>
              {canEdit ? 'كيف تعمل هذه الصفحة؟' : 'عرض فقط'}
            </p>
            <p className={`text-xs mt-1 ${canEdit ? 'text-blue-700' : 'text-slate-700'}`}>
              {canEdit
                ? 'الأسعار التي تُدخلها هنا تُستخدم مباشرة في حساب التكلفة التقديرية (BOQ). تأكد من تحديثها دورياً لتعكس تقلبات السوق المحلي.'
                : 'أنت في وضع القراءة فقط. لتعديل الأسعار، يرجى التواصل مع المهندس المدني.'}
            </p>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'إجمالي المواد', value: prices.length, icon: Package, color: 'text-[#D97706]', bg: 'bg-[#FAF6F0]' },
            { label: 'مواد ارتفعت', value: upCount, icon: ArrowUpRight, color: 'text-red-600', bg: 'bg-red-50' },
            { label: 'مواد انخفضت', value: downCount, icon: ArrowDownRight, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'قيمة المخزون', value: `${totalStockValue.toLocaleString('en-US', { maximumFractionDigits: 0 })} $`, icon: DollarSign, color: 'text-blue-600', bg: 'bg-blue-50' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Card className="hover:shadow-md transition">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">{stat.label}</p>
                    <p className="text-3xl font-bold text-[#3E2A20]">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                    <stat.icon className="h-7 w-7" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#A89080]" />
            <input
              type="text"
              placeholder="ابحث عن مادة أو مصدر..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 bg-white border border-[#E5D9CC] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D97706]"
            />
          </div>
          <div className="flex gap-2 bg-white p-1 rounded-lg border border-[#E5D9CC]">
            {[
              { key: 'all', label: 'الكل' },
              { key: 'up', label: 'مرتفع' },
              { key: 'down', label: 'منخفض' },
              { key: 'stable', label: 'مستقر' },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setFilterTrend(f.key as any)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition ${
                  filterTrend === f.key
                    ? 'bg-[#D97706] text-white'
                    : 'text-[#6B5B4A] hover:bg-[#FAF6F0]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Material Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredPrices.map((price, index) => (
              <motion.div
                key={price.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                whileHover={{ y: -4 }}
              >
                <Card className="h-full hover:shadow-lg transition-all">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-[#3E2A20] text-lg">{price.material}</h3>
                      <p className="text-xs text-[#A89080]">{price.source}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${
                      price.trend === 'up' ? 'bg-red-50 text-red-600' :
                      price.trend === 'down' ? 'bg-green-50 text-green-600' :
                      'bg-slate-50 text-slate-500'
                    }`}>
                      {price.trend === 'up' ? <TrendingUp className="h-5 w-5" /> :
                       price.trend === 'down' ? <TrendingDown className="h-5 w-5" /> :
                       <Minus className="h-5 w-5" />}
                    </div>
                  </div>

                  {/* Sparkline */}
                  <div className="mb-3 flex justify-end">
                    <Sparkline
                      data={price.history}
                      color={price.trend === 'up' ? '#DC2626' : price.trend === 'down' ? '#16A34A' : '#94A3B8'}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div>
                      <p className="text-xs text-[#7B5B4A]">المخزون المتبقي</p>
                      <p className="text-lg font-bold text-[#3E2A20]">
                        {price.stock.toLocaleString('en-US')} <span className="text-xs font-normal">{price.unit}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#7B5B4A]">سعر الوحدة</p>
                      <p className="text-lg font-bold text-[#D97706]">{price.price} $</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="text-[#A89080]">آخر تحديث: {price.effectiveDate}</span>
                    {price.trend === 'up' ? (
                      <span className="flex items-center gap-1 text-red-600 font-bold">
                        <ArrowUpRight className="h-3 w-3" />
                        +{(((price.price - price.previousPrice) / price.previousPrice) * 100).toFixed(1)}%
                      </span>
                    ) : price.trend === 'down' ? (
                      <span className="flex items-center gap-1 text-green-600 font-bold">
                        <ArrowDownRight className="h-3 w-3" />
                        {(((price.price - price.previousPrice) / price.previousPrice) * 100).toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-slate-400 font-bold">مستقر</span>
                    )}
                  </div>

                  {canEdit && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleEditPrice(price)}
                      className="w-full flex items-center justify-center gap-1 px-3 py-2 bg-[#FAF6F0] text-[#D97706] rounded-lg text-sm font-bold hover:bg-[#F5EDE4] transition"
                    >
                      <Edit className="h-4 w-4" />
                      تعديل السعر
                    </motion.button>
                  )}
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredPrices.length === 0 && (
          <div className="bg-white rounded-xl border border-[#E5D9CC] p-12 text-center">
            <Package className="h-12 w-12 text-[#A89080] mx-auto mb-4" />
            <p className="text-lg font-medium text-[#6B5B4A]">لا توجد مواد مطابقة</p>
          </div>
        )}

        {/* Table */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-[#3E2A20]">جميع الأسعار</h3>
            <BarChart3 className="h-5 w-5 text-[#D97706]" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5D9CC]">
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">المادة</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">الوحدة</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">المخزون</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">السعر الحالي ($)</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">السعر السابق ($)</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">الاتجاه</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">المصدر</th>
                  <th className="text-right py-3 px-2 font-medium text-[#6B5B4A]">تاريخ السريان</th>
                  {canEdit && <th className="text-center py-3 px-2 font-medium text-[#6B5B4A]">إجراء</th>}
                </tr>
              </thead>
              <tbody>
                {filteredPrices.map((price) => (
                  <tr key={price.id} className="border-b border-[#F5EFE7] hover:bg-[#FAF6F0]">
                    <td className="py-3 px-2 font-bold text-[#3E2A20]">{price.material}</td>
                    <td className="py-3 px-2 text-[#6B5B4A]">{price.unit}</td>
                    <td className="py-3 px-2 text-[#6B5B4A]">{price.stock.toLocaleString('en-US')}</td>
                    <td className="py-3 px-2 font-bold text-[#D97706]">{price.price}</td>
                    <td className="py-3 px-2 text-[#6B5B4A]">{price.previousPrice}</td>
                    <td className="py-3 px-2">
                      {price.trend === 'up' ? (
                        <span className="inline-flex items-center gap-1 text-red-600 text-xs font-bold">
                          <ArrowUpRight className="h-4 w-4" /> +{(((price.price - price.previousPrice) / price.previousPrice) * 100).toFixed(1)}%
                        </span>
                      ) : price.trend === 'down' ? (
                        <span className="inline-flex items-center gap-1 text-green-600 text-xs font-bold">
                          <ArrowDownRight className="h-4 w-4" /> {(((price.price - price.previousPrice) / price.previousPrice) * 100).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs font-bold">مستقر</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-[#6B5B4A] text-xs">{price.source}</td>
                    <td className="py-3 px-2">
                      <span className="inline-flex items-center gap-1 text-[#6B5B4A] text-xs">
                        <Calendar className="h-3.5 w-3.5 text-[#A89080]" />
                        {price.effectiveDate}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="py-3 px-2 text-center">
                        <button
                          onClick={() => handleEditPrice(price)}
                          className="p-1.5 text-[#D97706] hover:bg-[#FAF6F0] rounded transition"
                          title="تعديل"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Footer Info */}
        <div className="flex items-center gap-2 text-xs text-[#A89080]">
          <History className="h-4 w-4" />
          <p>آخر تحديث للأسعار: {new Date().toLocaleDateString('en-US')} — سيتم تسجيل كل تعديل في سجل التدقيق</p>
        </div>
      </div>

      {/* Modal إضافة/تعديل سعر */}
      <AnimatePresence>
        {canEdit && isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full"
            >
              <div className="flex items-center justify-between p-6 border-b border-[#E5D9CC]">
                <h2 className="text-xl font-bold text-[#3E2A20]">
                  {editingPrice ? `تعديل سعر: ${editingPrice.material}` : 'إضافة مادة جديدة'}
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 hover:bg-[#FAF6F0] rounded-lg transition"
                >
                  <X className="h-5 w-5 text-[#6B5B4A]" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#3E2A20] mb-1">اسم المادة</label>
                  <input
                    type="text"
                    defaultValue={editingPrice?.material || ''}
                    className="w-full px-3 py-2.5 border border-[#E5D9CC] rounded-lg focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                    placeholder="مثال: أسمنت"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#3E2A20] mb-1">الوحدة</label>
                    <select
                      defaultValue={editingPrice?.unit || 'طن'}
                      className="w-full px-3 py-2.5 border border-[#E5D9CC] rounded-lg bg-white"
                    >
                      <option value="طن">طن</option>
                      <option value="م³">م³</option>
                      <option value="وحدة">وحدة</option>
                      <option value="ساعة">ساعة</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#3E2A20] mb-1">السعر ($)</label>
                    <div className="relative">
                      <DollarSign className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A89080]" />
                      <input
                        type="number"
                        defaultValue={editingPrice?.price || ''}
                        className="w-full pr-8 pl-3 py-2.5 border border-[#E5D9CC] rounded-lg focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                        placeholder="85"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#3E2A20] mb-1">المخزون</label>
                    <input
                      type="number"
                      defaultValue={editingPrice?.stock || ''}
                      className="w-full px-3 py-2.5 border border-[#E5D9CC] rounded-lg focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                      placeholder="1250"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#3E2A20] mb-1">المصدر</label>
                    <input
                      type="text"
                      defaultValue={editingPrice?.source || ''}
                      className="w-full px-3 py-2.5 border border-[#E5D9CC] rounded-lg focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                      placeholder="نشرة أسعار محلية"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#3E2A20] mb-1">تاريخ السريان</label>
                  <input
                    type="date"
                    defaultValue={editingPrice?.effectiveDate || new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2.5 border border-[#E5D9CC] rounded-lg focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex gap-2 p-6 border-t border-[#E5D9CC]">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2.5 border border-[#E5D9CC] text-[#6B5B4A] rounded-lg font-bold hover:bg-[#FAF6F0] transition"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 px-4 py-2.5 bg-[#D97706] text-white rounded-lg font-bold hover:bg-[#B45309] transition"
                >
                  <Save className="h-5 w-5 inline ml-1" />
                  {editingPrice ? 'حفظ التعديلات' : 'إضافة المادة'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}