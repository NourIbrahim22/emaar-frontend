import { useState, useEffect } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import MapView from '../../components/map/MapView';
import type { UserRole } from '../../types/user.types';
import admin1Url from '../../assets/syr_admin1.geojson?url';
import admin2Url from '../../assets/syr_admin2.geojson?url';
import admin3Url from '../../assets/syr_admin3.geojson?url';

interface MapPageProps {
  userRole: UserRole;
}

interface AdminUnit {
  pcode: string;
  name: string;
  parentPcode?: string;
}

export default function MapPage({ userRole }: MapPageProps) {
  const [governorates, setGovernorates] = useState<AdminUnit[]>([]);
  const [districts, setDistricts] = useState<AdminUnit[]>([]);
  const [subdistricts, setSubdistricts] = useState<AdminUnit[]>([]);

  const [selectedGovernorate, setSelectedGovernorate] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedSubdistrict, setSelectedSubdistrict] = useState('');

  // تحميل البيانات عند بدء التشغيل
  useEffect(() => {
    const loadData = async () => {
      // تحميل المحافظات
      const admin1 = await fetch(admin1Url).then(res => res.json());
      setGovernorates(admin1.features.map((f: any) => ({
        pcode: f.properties.adm1_pcode,
        name: f.properties.adm1_name1 || f.properties.adm1_name,
      })));

      // تحميل المناطق
      const admin2 = await fetch(admin2Url).then(res => res.json());
      setDistricts(admin2.features.map((f: any) => ({
        pcode: f.properties.adm2_pcode,
        name: f.properties.adm2_name1 || f.properties.adm2_name,
        parentPcode: f.properties.adm1_pcode,
      })));

      // تحميل النواحي
      const admin3 = await fetch(admin3Url).then(res => res.json());
      setSubdistricts(admin3.features.map((f: any) => ({
        pcode: f.properties.adm3_pcode,
        name: f.properties.adm3_name1 || f.properties.adm3_name,
        parentPcode: f.properties.adm2_pcode,
      })));
    };

    loadData();
  }, []);

  // تصفية المناطق بناءً على المحافظة المختارة
  const filteredDistricts = selectedGovernorate
    ? districts.filter(d => d.parentPcode === selectedGovernorate)
    : districts;

  // تصفية النواحي بناءً على المنطقة المختارة
  const filteredSubdistricts = selectedDistrict
    ? subdistricts.filter(s => s.parentPcode === selectedDistrict)
    : selectedGovernorate
    ? subdistricts.filter(s => {
        const district = districts.find(d => d.pcode === s.parentPcode);
        return district?.parentPcode === selectedGovernorate;
      })
    : subdistricts;

  // تحديد الفلتر النهائي للخريطة
  const getFilter = () => {
    if (selectedSubdistrict) return { pcode: selectedSubdistrict, level: 'adm3' as const };
    if (selectedDistrict) return { pcode: selectedDistrict, level: 'adm2' as const };
    if (selectedGovernorate) return { pcode: selectedGovernorate, level: 'adm1' as const };
    return { pcode: undefined, level: undefined };
  };

  const filter = getFilter();

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-[#3E2A20]">الخريطة التفاعلية</h1>
          <p className="text-slate-500 mt-1">استعرض الأضرار حسب المحافظة والمنطقة والناحية</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* لوحة الفلاتر */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-[#E5D9CC]">
              <h3 className="font-bold text-[#3E2A20] mb-4">الفلاتر</h3>

              {/* المحافظة */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-[#3E2A20] mb-2">المحافظة</label>
                <select
                  value={selectedGovernorate}
                  onChange={(e) => {
                    setSelectedGovernorate(e.target.value);
                    setSelectedDistrict('');
                    setSelectedSubdistrict('');
                  }}
                  className="w-full px-3 py-2 border border-[#E5D9CC] rounded-lg bg-white text-sm focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                >
                  <option value="">الكل</option>
                  {governorates.map((gov) => (
                    <option key={gov.pcode} value={gov.pcode}>{gov.name}</option>
                  ))}
                </select>
              </div>

              {/* المنطقة */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-[#3E2A20] mb-2">المنطقة</label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => {
                    setSelectedDistrict(e.target.value);
                    setSelectedSubdistrict('');
                  }}
                  disabled={!selectedGovernorate}
                  className="w-full px-3 py-2 border border-[#E5D9CC] rounded-lg bg-white text-sm focus:ring-2 focus:ring-[#D97706] focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">الكل</option>
                  {filteredDistricts.map((dist) => (
                    <option key={dist.pcode} value={dist.pcode}>{dist.name}</option>
                  ))}
                </select>
              </div>

              {/* الناحية */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-[#3E2A20] mb-2">الناحية</label>
                <select
                  value={selectedSubdistrict}
                  onChange={(e) => setSelectedSubdistrict(e.target.value)}
                  disabled={!selectedDistrict}
                  className="w-full px-3 py-2 border border-[#E5D9CC] rounded-lg bg-white text-sm focus:ring-2 focus:ring-[#D97706] focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">الكل</option>
                  {filteredSubdistricts.map((sub) => (
                    <option key={sub.pcode} value={sub.pcode}>{sub.name}</option>
                  ))}
                </select>
              </div>

              {/* زر إعادة تعيين */}
              {(selectedGovernorate || selectedDistrict || selectedSubdistrict) && (
                <button
                  onClick={() => {
                    setSelectedGovernorate('');
                    setSelectedDistrict('');
                    setSelectedSubdistrict('');
                  }}
                  className="w-full bg-[#FAF6F0] text-[#6B5B4A] py-2 rounded-lg text-sm font-bold hover:bg-[#F5EDE4] transition"
                >
                  إظهار الكل
                </button>
              )}
            </div>
          </div>

          {/* الخريطة */}
          <div className="lg:col-span-3">
            <MapView filterPcode={filter.pcode} filterLevel={filter.level} />
          </div>
        </div>
      </div>
    </MainLayout>
  );
}