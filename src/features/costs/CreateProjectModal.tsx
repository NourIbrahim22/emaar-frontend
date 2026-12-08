import { useState, useEffect } from 'react';
import { X, FolderKanban, MapPin, Calculator, Send, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MapView from '../../components/map/MapView';
import admin1Url from '../../assets/syr_admin1.geojson?url';
import admin2Url from '../../assets/syr_admin2.geojson?url';
import admin3Url from '../../assets/syr_admin3.geojson?url';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (project: any) => void;
}

interface AdminUnit {
  pcode: string;
  name: string;
  parentPcode?: string;
}

interface BOQItem {
  id: number;
  material: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

const initialBOQ: BOQItem[] = [
  { id: 1, material: 'أسمنت', quantity: 1250, unit: 'طن', unitPrice: 85 },
  { id: 2, material: 'حديد تسليح', quantity: 320, unit: 'طن', unitPrice: 620 },
  { id: 3, material: 'رمل', quantity: 4500, unit: 'م³', unitPrice: 12 },
  { id: 4, material: 'حصى', quantity: 3200, unit: 'م³', unitPrice: 15 },
  { id: 5, material: 'طوب', quantity: 85000, unit: 'وحدة', unitPrice: 0.35 },
  { id: 6, material: 'عمالة', quantity: 12000, unit: 'ساعة', unitPrice: 3.5 },
];

export default function CreateProjectModal({ isOpen, onClose, onCreated }: CreateProjectModalProps) {
  const [step, setStep] = useState(1);
  const [projectName, setProjectName] = useState('');
  const [sector, setSector] = useState('housing');
  const [description, setDescription] = useState('');
  const [boqItems, setBoqItems] = useState<BOQItem[]>(initialBOQ);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [hasCalculated, setHasCalculated] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);

  const [governorates, setGovernorates] = useState<AdminUnit[]>([]);
  const [districts, setDistricts] = useState<AdminUnit[]>([]);
  const [subdistricts, setSubdistricts] = useState<AdminUnit[]>([]);

  const [selectedGovernorate, setSelectedGovernorate] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedSubdistrict, setSelectedSubdistrict] = useState('');

  // تحميل بيانات التقسيمات الإدارية
  useEffect(() => {
    if (!isOpen) return;

    const loadData = async () => {
      const admin1 = await fetch(admin1Url).then(res => res.json());
      setGovernorates(admin1.features.map((f: any) => ({
        pcode: f.properties.adm1_pcode,
        name: f.properties.adm1_name1 || f.properties.adm1_name,
      })));

      const admin2 = await fetch(admin2Url).then(res => res.json());
      setDistricts(admin2.features.map((f: any) => ({
        pcode: f.properties.adm2_pcode,
        name: f.properties.adm2_name1 || f.properties.adm2_name,
        parentPcode: f.properties.adm1_pcode,
      })));

      const admin3 = await fetch(admin3Url).then(res => res.json());
      setSubdistricts(admin3.features.map((f: any) => ({
        pcode: f.properties.adm3_pcode,
        name: f.properties.adm3_name1 || f.properties.adm3_name,
        parentPcode: f.properties.adm2_pcode,
      })));
    };

    loadData();
  }, [isOpen]);

  // إعادة تعيين الحالة عند الإغلاق
  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setProjectName('');
      setSector('housing');
      setDescription('');
      setBoqItems(initialBOQ);
      setHasCalculated(false);
      setSelectedGovernorate('');
      setSelectedDistrict('');
      setSelectedSubdistrict('');
    }
  }, [isOpen]);

  const filteredDistricts = selectedGovernorate
    ? districts.filter(d => d.parentPcode === selectedGovernorate)
    : districts;

  const filteredSubdistricts = selectedDistrict
    ? subdistricts.filter(s => s.parentPcode === selectedDistrict)
    : selectedGovernorate
    ? subdistricts.filter(s => {
        const district = districts.find(d => d.pcode === s.parentPcode);
        return district?.parentPcode === selectedGovernorate;
      })
    : subdistricts;

  const getFilter = () => {
    if (selectedSubdistrict) return { pcode: selectedSubdistrict, level: 'adm3' as const };
    if (selectedDistrict) return { pcode: selectedDistrict, level: 'adm2' as const };
    if (selectedGovernorate) return { pcode: selectedGovernorate, level: 'adm1' as const };
    return { pcode: undefined, level: undefined };
  };

  const filter = getFilter();

  const totalBOQ = boqItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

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

  const handleNext = () => {
    if (step === 1 && !projectName.trim()) {
      alert('يرجى إدخال اسم المشروع');
      return;
    }
    if (step === 2 && !selectedGovernorate) {
      alert('يرجى تحديد المنطقة');
      return;
    }
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSubmit = () => {
    const regionName = selectedSubdistrict
      ? subdistricts.find(s => s.pcode === selectedSubdistrict)?.name
      : selectedDistrict
      ? districts.find(d => d.pcode === selectedDistrict)?.name
      : governorates.find(g => g.pcode === selectedGovernorate)?.name;

    onCreated({
      name: projectName,
      sector,
      description,
      pcode: filter.pcode,
      regionName: `${governorates.find(g => g.pcode === selectedGovernorate)?.name} - ${regionName}`,
      boqItems,
      totalBOQ,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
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
            transition={{ duration: 0.3 }}
            className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Header with Steps */}
            <div className="p-6 border-b border-[#E5D9CC]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-[#FAF6F0] rounded-lg text-[#D97706]">
                    <FolderKanban className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-[#3E2A20]">إنشاء مشروع جديد</h2>
                    <p className="text-sm text-[#6B5B4A]">الخطوة {step} من 4</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-[#FAF6F0] rounded-lg transition">
                  <X className="h-5 w-5 text-[#6B5B4A]" />
                </button>
              </div>

              {/* Progress Steps */}
              <div className="flex items-center gap-2">
                {[
                  { num: 1, label: 'المعلومات', icon: FolderKanban },
                  { num: 2, label: 'المنطقة', icon: MapPin },
                  { num: 3, label: 'BOQ', icon: Calculator },
                  { num: 4, label: 'الحساب', icon: Send },
                ].map((s, idx) => (
                  <div key={s.num} className="flex items-center flex-1">
                    <div className={`flex items-center gap-2 ${step >= s.num ? 'text-[#D97706]' : 'text-[#A89080]'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                        step > s.num ? 'bg-green-500 text-white' : step === s.num ? 'bg-[#D97706] text-white' : 'bg-[#E5D9CC] text-[#A89080]'
                      }`}>
                        {step > s.num ? <Check className="h-4 w-4" /> : s.num}
                      </div>
                      <span className="text-xs font-bold hidden sm:inline">{s.label}</span>
                    </div>
                    {idx < 3 && <div className={`flex-1 h-0.5 mx-2 ${step > s.num ? 'bg-green-500' : 'bg-[#E5D9CC]'}`}></div>}
                  </div>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="p-6">
              {/* Step 1: معلومات المشروع */}
              {step === 1 && (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#3E2A20] mb-2">اسم المشروع</label>
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="مثال: إعادة بناء 200 وحدة سكنية"
                      className="w-full px-3 py-2.5 border border-[#E5D9CC] rounded-lg focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#3E2A20] mb-2">القطاع</label>
                      <select
                        value={sector}
                        onChange={(e) => setSector(e.target.value)}
                        className="w-full px-3 py-2.5 border border-[#E5D9CC] rounded-lg bg-white"
                      >
                        <option value="housing">سكني</option>
                        <option value="health">صحي</option>
                        <option value="education">تعليمي</option>
                        <option value="infrastructure">بنية تحتية</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#3E2A20] mb-2">الوصف (اختياري)</label>
                      <input
                        type="text"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="وصف مختصر"
                        className="w-full px-3 py-2.5 border border-[#E5D9CC] rounded-lg focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: تحديد المنطقة */}
              {step === 2 && (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#6B5B4A] mb-1">المحافظة</label>
                      <select
                        value={selectedGovernorate}
                        onChange={(e) => {
                          setSelectedGovernorate(e.target.value);
                          setSelectedDistrict('');
                          setSelectedSubdistrict('');
                        }}
                        className="w-full px-3 py-2 border border-[#E5D9CC] rounded-lg bg-white text-sm"
                      >
                        <option value="">اختر المحافظة</option>
                        {governorates.map((gov) => (
                          <option key={gov.pcode} value={gov.pcode}>{gov.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#6B5B4A] mb-1">المنطقة</label>
                      <select
                        value={selectedDistrict}
                        onChange={(e) => {
                          setSelectedDistrict(e.target.value);
                          setSelectedSubdistrict('');
                        }}
                        disabled={!selectedGovernorate}
                        className="w-full px-3 py-2 border border-[#E5D9CC] rounded-lg bg-white text-sm disabled:opacity-50"
                      >
                        <option value="">اختر المنطقة</option>
                        {filteredDistricts.map((dist) => (
                          <option key={dist.pcode} value={dist.pcode}>{dist.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#6B5B4A] mb-1">الناحية</label>
                      <select
                        value={selectedSubdistrict}
                        onChange={(e) => setSelectedSubdistrict(e.target.value)}
                        disabled={!selectedDistrict}
                        className="w-full px-3 py-2 border border-[#E5D9CC] rounded-lg bg-white text-sm disabled:opacity-50"
                      >
                        <option value="">اختر الناحية (اختياري)</option>
                        {filteredSubdistricts.map((sub) => (
                          <option key={sub.pcode} value={sub.pcode}>{sub.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {/* خريطة أكبر وأوضح */}
                  <div className="h-[450px] rounded-lg overflow-hidden border border-[#E5D9CC]">
                    <MapView filterPcode={filter.pcode} filterLevel={filter.level} />
                  </div>
                </motion.div>
              )}

              {/* Step 3: BOQ */}
              {step === 3 && (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#3E2A20]">جدول الكميات والمواد (BOQ)</h3>
                    <p className="text-xs text-[#A89080]">يمكنك تعديل أسعار الوحدات</p>
                  </div>
                  <div className="overflow-x-auto border border-[#E5D9CC] rounded-lg">
                    <table className="w-full text-sm">
                      <thead className="bg-[#FAF6F0]">
                        <tr>
                          <th className="text-right py-3 px-3 font-medium text-[#6B5B4A]">المادة</th>
                          <th className="text-right py-3 px-3 font-medium text-[#6B5B4A]">الكمية</th>
                          <th className="text-right py-3 px-3 font-medium text-[#6B5B4A]">الوحدة</th>
                          <th className="text-right py-3 px-3 font-medium text-[#6B5B4A]">سعر الوحدة ($)</th>
                          <th className="text-right py-3 px-3 font-medium text-[#6B5B4A]">الإجمالي ($)</th>
                          <th className="text-center py-3 px-3 font-medium text-[#6B5B4A]">إجراء</th>
                        </tr>
                      </thead>
                      <tbody>
                        {boqItems.map((item) => (
                          <tr key={item.id} className="border-t border-[#F5EFE7]">
                            <td className="py-3 px-3 font-bold text-[#3E2A20]">{item.material}</td>
                            <td className="py-3 px-3 text-[#6B5B4A]">{item.quantity.toLocaleString('en-US')}</td>
                            <td className="py-3 px-3 text-[#6B5B4A]">{item.unit}</td>
                            <td className="py-3 px-3">
                              {editingId === item.id ? (
                                <input
                                  type="number"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-24 px-2 py-1 border border-[#D97706] rounded text-sm"
                                  autoFocus
                                />
                              ) : (
                                <span className="text-[#6B5B4A]">{item.unitPrice}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-bold text-[#D97706]">
                              {(item.quantity * item.unitPrice).toLocaleString('en-US')}
                            </td>
                            <td className="py-3 px-3 text-center">
                              {editingId === item.id ? (
                                <div className="flex items-center justify-center gap-1">
                                  <button onClick={() => handleSave(item.id)} className="p-1 text-green-600 hover:bg-green-50 rounded">
                                    <Check className="h-4 w-4" />
                                  </button>
                                  <button onClick={() => setEditingId(null)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                              ) : (
                                <button onClick={() => handleEdit(item.id, item.unitPrice)} className="p-1 text-[#6B5B4A] hover:text-[#D97706] hover:bg-[#FAF6F0] rounded">
                                  <Calculator className="h-4 w-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-[#FAF6F0]">
                        <tr>
                          <td colSpan={4} className="py-3 px-3 text-left font-bold text-[#3E2A20]">الإجمالي الكلي</td>
                          <td className="py-3 px-3 text-left font-bold text-[#D97706]">{totalBOQ.toLocaleString('en-US')} $</td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </motion.div>
              )}

              {/* Step 4: الحساب والإرسال */}
              {step === 4 && (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                  {!hasCalculated ? (
                    <div className="text-center py-8">
                      <Calculator className="h-12 w-12 text-[#D97706] mx-auto mb-4" />
                      <h3 className="text-lg font-bold text-[#3E2A20] mb-2">حساب التكلفة التقديرية</h3>
                      <p className="text-sm text-[#6B5B4A] mb-6">اضغط على الزر لحساب التكلفة بناءً على BOQ والمنطقة</p>
                      <button
                        onClick={handleCalculate}
                        disabled={isCalculating}
                        className="px-6 py-3 bg-[#D97706] text-white rounded-lg font-bold hover:bg-[#B45309] transition disabled:opacity-50"
                      >
                        {isCalculating ? 'جاري الحساب...' : 'حساب التكلفة'}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-white border-r-4 border-r-[#D97706] border border-[#E5D9CC] rounded-lg p-4">
                          <p className="text-xs text-[#6B5B4A] mb-1">التكلفة المتوقعة</p>
                          <p className="text-2xl font-bold text-[#3E2A20]">{totalBOQ.toLocaleString('en-US')} $</p>
                        </div>
                        <div className="bg-white border border-[#E5D9CC] rounded-lg p-4">
                          <p className="text-xs text-[#6B5B4A] mb-1">نطاق عدم اليقين</p>
                          <p className="text-xs text-[#6B5B4A]">منخفض: {(totalBOQ * 0.9).toLocaleString('en-US')} $</p>
                          <p className="text-xs text-[#6B5B4A]">مرتفع: {(totalBOQ * 1.1).toLocaleString('en-US')} $</p>
                        </div>
                        <div className="bg-white border border-[#E5D9CC] rounded-lg p-4">
                          <p className="text-xs text-[#6B5B4A] mb-1">نسبة التحقق</p>
                          <p className="text-2xl font-bold text-[#3E2A20]">62%</p>
                        </div>
                      </div>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                        <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-green-800 text-sm">التكلفة جاهزة للإرسال</p>
                          <p className="text-xs text-green-700 mt-1">سيتم إرسال تقرير المشروع مع BOQ والتكلفة إلى المهندس المدني.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            {/* Footer */}
            <div className="flex gap-2 p-6 border-t border-[#E5D9CC]">
              <button
                onClick={onClose}
                className="px-4 py-2.5 border border-[#E5D9CC] text-[#6B5B4A] rounded-lg font-bold hover:bg-[#FAF6F0] transition"
              >
                إلغاء
              </button>
              <div className="flex-1"></div>
              {step > 1 && (
                <button
                  onClick={handleBack}
                  className="flex items-center gap-1 px-4 py-2.5 border border-[#E5D9CC] text-[#6B5B4A] rounded-lg font-bold hover:bg-[#FAF6F0] transition"
                >
                  <ChevronRight className="h-4 w-4" />
                  السابق
                </button>
              )}
              {step < 4 ? (
                <button
                  onClick={handleNext}
                  className="flex items-center gap-1 px-4 py-2.5 bg-[#D97706] text-white rounded-lg font-bold hover:bg-[#B45309] transition"
                >
                  التالي
                  <ChevronLeft className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={!hasCalculated}
                  className="flex items-center gap-1 px-4 py-2.5 bg-[#D97706] text-white rounded-lg font-bold hover:bg-[#B45309] transition disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  إرسال للمهندس
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}