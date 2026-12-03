import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Layers3,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import StaticMap from '../../components/map/StaticMap';
import { damageRegions } from '../../components/map/mapData';
import type { DamageLevel, DamageRegion, MapLayers } from '../../components/map/mapData';
import type { UserRole } from '../../types/user.types';

interface MapPageProps {
  userRole: UserRole;
}

const damageOptions: { value: DamageLevel | ''; label: string }[] = [
  { value: '', label: 'جميع مستويات الضرر' },
  { value: 'destroyed', label: 'مدمر كلياً' },
  { value: 'major', label: 'ضرر كبير' },
  { value: 'minor', label: 'ضرر متوسط' },
  { value: 'safe', label: 'سليم' },
];

const initialLayers: MapLayers = { damage: true, roads: false, risks: false };

const mapPageStyles = `
  .map-page {
    font-family: 'Tajawal', sans-serif;
  }

  .map-page h1,
  .map-page h2,
  .map-page h3 {
    font-family: 'Cairo', 'Tajawal', sans-serif;
  }

  .map-workspace {
    height: min(76vh, 790px);
    min-height: 570px;
  }

  .map-workspace > .emaar-map {
    height: 100%;
  }

  .map-search-input {
    border: 1px solid rgb(255 255 255 / 12%);
    background: rgb(44 59 68 / 94%);
    color: #FAF6F0;
    box-shadow: 0 12px 32px rgb(0 0 0 / 24%);
    backdrop-filter: blur(18px);
  }

  .map-search-input::placeholder {
    color: #5A7888;
  }

  .map-search-input:focus {
    border-color: rgb(232 169 143 / 72%);
    outline: none;
    box-shadow: 0 0 0 3px rgb(232 169 143 / 14%), 0 12px 32px rgb(0 0 0 / 24%);
  }

  .map-filter-select {
    width: 100%;
    appearance: none;
    border: 1px solid #F5EFE7;
    border-radius: 12px;
    background: #FAF6F0;
    padding: 11px 12px;
    color: #3E2A20;
    font-size: 13px;
    transition: border-color 160ms ease, box-shadow 160ms ease;
  }

  .map-filter-select:focus {
    border-color: #D4A05A;
    outline: none;
    box-shadow: 0 0 0 3px rgb(141 96 50 / 15%);
  }

  @media (max-width: 640px) {
    .map-workspace {
      height: 72vh;
      min-height: 490px;
    }
  }
`;

const panelVariants: Variants = {
  hidden: { x: '105%', opacity: 0.6 },
  visible: { x: 0, opacity: 1, transition: { type: 'spring', stiffness: 310, damping: 32 } },
  exit: { x: '105%', opacity: 0, transition: { duration: 0.22, ease: 'easeIn' } },
};

const fadeVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.18 } },
};

const damageColors: Record<DamageLevel, string> = {
  destroyed: '#B85C4A',
  major: '#C97B5A',
  minor: '#D4A05A',
  safe: '#7A8B5A',
};

export default function MapPage({ userRole }: MapPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const [selectedGovernorate, setSelectedGovernorate] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedDamage, setSelectedDamage] = useState<DamageLevel | ''>('');
  const [focusRegion, setFocusRegion] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [layers, setLayers] = useState<MapLayers>(initialLayers);

  const governorates = useMemo(
    () => Array.from(
      new Map(damageRegions.map(({ governorateId, governorate }) => [governorateId, governorate])).entries(),
    ),
    [],
  );
  const districts = useMemo(
    () => Array.from(new Set(
      damageRegions
        .filter((region) => !selectedGovernorate || region.governorateId === selectedGovernorate)
        .map((region) => region.district),
    )),
    [selectedGovernorate],
  );
  const visibleRegions = useMemo(
    () => damageRegions.filter((region) =>
      (!selectedGovernorate || region.governorateId === selectedGovernorate)
      && (!selectedDistrict || region.district === selectedDistrict)
      && (!selectedDamage || region.damageLevel === selectedDamage),
    ),
    [selectedDamage, selectedDistrict, selectedGovernorate],
  );
  const searchResults = useMemo(() => {
    const query = searchValue.trim().toLocaleLowerCase('ar');
    if (!query) return [];
    return damageRegions
      .filter((region) =>
        `${region.name} ${region.district} ${region.governorate}`.toLocaleLowerCase('ar').includes(query),
      )
      .slice(0, 5);
  }, [searchValue]);

  const selectSearchRegion = (region: DamageRegion) => {
    setSearchValue(`${region.name} · ${region.governorate}`);
    setSelectedGovernorate(region.governorateId);
    setSelectedDistrict(region.district);
    setSelectedDamage('');
    setFocusRegion(region.id);
    setSearchOpen(false);
  };

  const resetFilters = () => {
    setSelectedGovernorate('');
    setSelectedDistrict('');
    setSelectedDamage('');
    setFocusRegion(null);
  };

  const toggleLayer = (layer: keyof MapLayers) => {
    setLayers((current) => ({ ...current, [layer]: !current[layer] }));
  };

  return (
    <MainLayout userRole={userRole}>
      <style>{mapPageStyles}</style>
      <motion.div
        className="map-page space-y-6"
        dir="rtl"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      >
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-2 text-xs font-bold tracking-wide text-[#7B5B4A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#647246]"></span>
              استكشاف البيانات المكانية
            </div>
            <h1 className="text-2xl font-bold text-[#3E2A20] sm:text-3xl">الخريطة التفاعلية</h1>
            <p className="mt-1 text-sm text-[#7B5B4A]">استكشف مؤشرات المناطق واطّلع على مستويات الضرر والاحتياج.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#F5EFE7] bg-white px-3.5 py-2.5 text-xs text-[#7B5B4A] shadow-sm">
            <MapPin className="h-4 w-4 text-[#4D5938]" />
            <span>{visibleRegions.length} مناطق معروضة</span>
          </div>
        </header>

        <section className="map-workspace relative isolate overflow-hidden rounded-xl border border-[#E5D9CC] bg-[#FAF6F0] shadow-sm" aria-label="خريطة الأضرار في سوريا">
          <div className="absolute left-1/2 top-4 z-20 w-[min(90%,560px)] -translate-x-1/2">
            <div className="relative">
              <Search className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchValue}
                onChange={(event) => {
                  setSearchValue(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && searchResults[0]) {
                    event.preventDefault();
                    selectSearchRegion(searchResults[0]);
                  }
                  if (event.key === 'Escape') setSearchOpen(false);
                }}
                placeholder="ابحث عن حي أو مدينة..."
                aria-label="ابحث عن موقع"
                aria-expanded={searchOpen && searchResults.length > 0}
                aria-controls="map-search-results"
                className="map-search-input h-12 w-full rounded-2xl py-3 pr-11 pl-24 text-sm"
              />
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                className="absolute left-1.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-lg border border-[#E5D9CC] bg-white px-3 py-2 text-xs font-bold text-[#6B5B4A] transition hover:border-[#D97706] hover:text-[#D97706]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                تصفية
              </button>

              <AnimatePresence>
                {searchOpen && searchResults.length > 0 && (
                  <motion.ul
                    id="map-search-results"
                    role="listbox"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute inset-x-0 top-[calc(100%+8px)] z-30 m-0 list-none overflow-hidden rounded-xl border border-[#E5D9CC] bg-white p-1.5 shadow-md"
                  >
                    {searchResults.map((region) => (
                      <li key={region.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={focusRegion === region.id}
                          onClick={() => selectSearchRegion(region)}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right transition hover:bg-[#FAF6F0]"
                        >
                          <span
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                            style={{ backgroundColor: `${damageColors[region.damageLevel]}22`, color: damageColors[region.damageLevel] }}
                          >
                            <MapPin className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-[#3E2A20]">{region.name}</span>
                            <span className="mt-0.5 block text-[11px] text-[#6B5B4A]">{region.district} · {region.governorate}</span>
                          </span>
                          <span className="text-xs font-bold" style={{ color: damageColors[region.damageLevel] }}>{region.damagePercent}٪</span>
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          </div>

          <StaticMap
            className="h-full min-h-0 rounded-none border-0"
            governorate={selectedGovernorate}
            district={selectedDistrict}
            damageLevel={selectedDamage}
            focusRegion={focusRegion}
            layers={layers}
            onRegionSelect={(region) => setFocusRegion(region.id)}
          />

          <div className="absolute bottom-4 right-4 z-20">
            <button
              type="button"
              aria-expanded={layersOpen}
              onClick={() => setLayersOpen((open) => !open)}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#E5D9CC] bg-white px-3.5 text-sm font-bold text-[#3E2A20] shadow-sm transition hover:border-[#D97706] hover:text-[#D97706]"
            >
              <Layers3 className="h-4 w-4" />
              الطبقات
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${layersOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {layersOpen && (
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  className="absolute bottom-[calc(100%+10px)] right-0 w-52 rounded-xl border border-[#E5D9CC] bg-white p-2 shadow-md"
                  dir="rtl"
                >
                  <p className="px-3 py-2 text-[10px] font-bold tracking-wide text-slate-400">إظهار على الخريطة</p>
                  {([
                    ['damage', 'مؤشرات الأضرار', '#B85C4A'],
                    ['roads', 'المحاور والطرق', '#E8A98F'],
                    ['risks', 'مناطق التحقق الميداني', '#B5654A'],
                  ] as const).map(([key, label, color]) => (
                    <button
                      key={key}
                      type="button"
                      role="switch"
                      aria-checked={layers[key]}
                      onClick={() => toggleLayer(key)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right text-xs text-[#6B5B4A] transition hover:bg-[#FAF6F0]"
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }}></span>
                      <span className="flex-1">{label}</span>
                      <span className={`grid h-4 w-4 place-items-center rounded border ${layers[key] ? 'border-[#AE793D] bg-[#AE793D] text-[#3E2A20]' : 'border-slate-500'}`}>
                        {layers[key] && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="absolute bottom-4 left-4 z-10 rounded-lg border border-[#E5D9CC] bg-white/95 px-3 py-2 text-[10px] text-[#6B5B4A] shadow-sm">
            المواقع ومؤشرات الضرر تقديرية للعرض التوضيحي
          </div>

          <AnimatePresence>
            {filtersOpen && (
              <>
                <motion.button
                  type="button"
                  aria-label="إغلاق لوحة التصفية"
                  variants={fadeVariants}
                  initial={shouldReduceMotion ? false : 'hidden'}
                  animate="visible"
                  exit="exit"
                  onClick={() => setFiltersOpen(false)}
                  className="absolute inset-0 z-30 cursor-default bg-[#3E2A20]/55 backdrop-blur-[2px]"
                />
                <motion.aside
                  variants={panelVariants}
                  initial={shouldReduceMotion ? false : 'hidden'}
                  animate="visible"
                  exit="exit"
                  className="absolute bottom-0 right-0 top-0 z-40 flex w-[min(88vw,370px)] flex-col border-l border-white/70 bg-[#FAF6F0] shadow-2xl shadow-black/30"
                  aria-label="عوامل تصفية الخريطة"
                  dir="rtl"
                >
                  <div className="flex items-start justify-between border-b border-[#F5EFE7] px-5 py-5">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#FAF6F0] text-[#4D5938]">
                        <SlidersHorizontal className="h-[18px] w-[18px]" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[#4D5938]">تصفية المناطق</h2>
                        <p className="mt-1 text-xs text-[#7B5B4A]">خصص البيانات التي تظهر على الخريطة</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="إغلاق"
                      onClick={() => setFiltersOpen(false)}
                      className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 space-y-5 overflow-y-auto p-5">
                    <div>
                      <label htmlFor="map-governorate" className="mb-2 block text-xs font-bold text-[#4D5938]">المحافظة</label>
                      <div className="relative">
                        <select
                          id="map-governorate"
                          value={selectedGovernorate}
                          onChange={(event) => {
                            setSelectedGovernorate(event.target.value);
                            setSelectedDistrict('');
                          }}
                          className="map-filter-select"
                        >
                          <option value="">جميع المحافظات</option>
                          {governorates.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B5B4A]" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="map-district" className="mb-2 block text-xs font-bold text-[#4D5938]">المنطقة / القضاء</label>
                      <div className="relative">
                        <select
                          id="map-district"
                          value={selectedDistrict}
                          onChange={(event) => setSelectedDistrict(event.target.value)}
                          className="map-filter-select"
                        >
                          <option value="">جميع المناطق</option>
                          {districts.map((district) => <option key={district} value={district}>{district}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B5B4A]" />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="map-damage-level" className="mb-2 block text-xs font-bold text-[#4D5938]">مستوى الضرر</label>
                      <div className="relative">
                        <select
                          id="map-damage-level"
                          value={selectedDamage}
                          onChange={(event) => setSelectedDamage(event.target.value as DamageLevel | '')}
                          className="map-filter-select"
                        >
                          {damageOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B5B4A]" />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-[#F5EFE7] bg-[#FAF6F0] px-3.5 py-3 text-xs text-[#4D5938]">
                      <MapPin className="h-4 w-4 shrink-0 text-[#4D5938]" />
                      <span>تطابق الفلاتر <strong className="text-[#4D5938]">{visibleRegions.length}</strong> مناطق</span>
                    </div>
                  </div>

                  <div className="flex gap-2 border-t border-[#F5EFE7] p-5">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#F5EFE7] bg-white px-3 py-3 text-sm font-bold text-[#4D5938] transition hover:bg-[#FAF6F0]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      إعادة ضبط
                    </button>
                    <button
                      type="button"
                      onClick={() => setFiltersOpen(false)}
                      className="flex-1 rounded-lg bg-[#D97706] px-3 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#B45309]"
                    >
                      عرض النتائج
                    </button>
                  </div>
                </motion.aside>
              </>
            )}
          </AnimatePresence>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#7B5B4A]">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-[#8D6032]" />
            الطبقات الإرشادية والبيانات المعروضة للتوضيح
          </span>
          <span>الخريطة الأساسية مقدمة من CARTO وبيانات OpenStreetMap</span>
        </footer>
      </motion.div>
    </MainLayout>
  );
}
