import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Download,
  HardHat,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import MainLayout from '../../components/layout/MainLayout';
import type { UserRole } from '../../types/user.types';

interface KPIsSummaryPageProps {
  userRole: UserRole;
}

type DateRange = '30' | '90' | '365';
type Sector = 'all' | 'residential' | 'health' | 'education' | 'infrastructure';

const sectorLabels: Record<Sector, string> = {
  all: 'الكل',
  residential: 'سكني',
  health: 'صحي',
  education: 'تعليمي',
  infrastructure: 'بنية تحتية',
};

const dateRangeLabels: Record<DateRange, string> = {
  '30': 'آخر 30 يوم',
  '90': 'آخر 90 يوم',
  '365': 'آخر سنة',
};

const sectorFactors: Record<Sector, number> = {
  all: 1,
  residential: 0.38,
  health: 0.21,
  education: 0.17,
  infrastructure: 0.24,
};

const dateFactors: Record<DateRange, number> = {
  '30': 0.62,
  '90': 0.82,
  '365': 1,
};

const projectSectorData = [
  { sector: 'سكني', projects: 42 },
  { sector: 'صحي', projects: 23 },
  { sector: 'تعليمي', projects: 18 },
  { sector: 'بنية تحتية', projects: 31 },
];

const monthlyBudgetData = [
  { month: 'يناير', budget: 112 },
  { month: 'فبراير', budget: 126 },
  { month: 'مارس', budget: 119 },
  { month: 'أبريل', budget: 148 },
  { month: 'مايو', budget: 157 },
  { month: 'يونيو', budget: 174 },
];

const damageRegionData = [
  { region: 'حلب', value: 34, color: '#B87333' },
  { region: 'ريف دمشق', value: 27, color: '#6B3A1F' },
  { region: 'حمص', value: 19, color: '#6B7A4A' },
  { region: 'حماة', value: 12, color: '#4A6372' },
  { region: 'أخرى', value: 8, color: '#C4A77D' },
];

const kpiIcons = [
  MapPin,
  Building2,
  HardHat,
  Wallet,
  TrendingUp,
  ShieldCheck,
  Users,
  CheckCircle2,
  CircleDollarSign,
  CalendarDays,
];

const kpiDefinitions = [
  { label: 'الأضرار المسجلة', base: 1247, unit: 'ضرراً', detail: 'تقديرات موثقة' },
  { label: 'المناطق المتضررة', base: 124, unit: 'منطقة', detail: 'في 14 محافظة' },
  { label: 'المشاريع النشطة', base: 86, unit: 'مشروعاً', detail: 'قيد التنفيذ' },
  { label: 'الميزانية المقدّرة', base: 216, unit: 'مليار دولار', detail: 'الاحتياج الإجمالي' },
  { label: 'العائد على الاستثمار', base: 18.4, unit: '%', detail: 'نسبة تقديرية' },
  { label: 'نسبة التحقق', base: 92, unit: '%', detail: 'من التقييمات' },
  { label: 'المستفيدون', base: 684000, unit: 'مستفيد', detail: 'من البرامج الحالية' },
  { label: 'المشاريع المكتملة', base: 43, unit: 'مشروعاً', detail: 'خلال الفترة' },
  { label: 'المشاريع المتأخرة', base: 11, unit: 'مشروعاً', detail: 'تحتاج متابعة' },
  { label: 'المشاريع المخططة', base: 129, unit: 'مشروعاً', detail: 'للمرحلة القادمة' },
] as const;

const tooltipStyle = {
  borderRadius: '12px',
  border: '1px solid #E5D5BF',
  backgroundColor: '#FFFBF5',
  color: '#2D1B0E',
  fontSize: '12px',
};

function formatMetric(value: number, unit: string) {
  if (unit === 'مستفيد') {
    return `${Math.round(value).toLocaleString('ar-EG')} مستفيد`;
  }
  if (unit === 'مليار دولار') {
    return `${value.toFixed(1)} مليار دولار`;
  }
  if (unit === '%') {
    return `${value.toFixed(1)}%`;
  }
  return `${Math.round(value).toLocaleString('ar-EG')} ${unit}`;
}

export default function KPIsSummaryPage({ userRole }: KPIsSummaryPageProps) {
  const [dateRange, setDateRange] = useState<DateRange>('90');
  const [sector, setSector] = useState<Sector>('all');

  const factor = dateFactors[dateRange] * sectorFactors[sector];

  const kpis = useMemo(
    () =>
      kpiDefinitions.map((kpi, index) => ({
        ...kpi,
        value:
          index === 4
            ? kpi.base + (sector === 'all' ? 0 : 1.2)
            : kpi.base * factor,
        icon: kpiIcons[index],
      })),
    [factor, sector],
  );

  const sectorChartData = useMemo(
    () =>
      projectSectorData
        .filter(
          (item) =>
            sector === 'all' || item.sector === sectorLabels[sector],
        )
        .map((item) => ({
          ...item,
          projects: Math.round(item.projects * dateFactors[dateRange]),
        })),
    [dateRange, sector],
  );

  const budgetChartData = useMemo(
    () =>
      monthlyBudgetData.map((item) => ({
        ...item,
        budget: Math.round(
          item.budget * dateFactors[dateRange] * sectorFactors[sector],
        ),
      })),
    [dateRange, sector],
  );

  const damageChartData = useMemo(
    () =>
      damageRegionData.map((item) => ({
        ...item,
        value: Math.round(
          item.value * dateFactors[dateRange] * sectorFactors[sector],
        ),
      })),
    [dateRange, sector],
  );

  const exportCsv = () => {
    const rows = [
      ['المؤشر', 'القيمة', 'الوحدة', 'التفاصيل'],
      ...kpis.map((kpi) => [kpi.label, kpi.value.toFixed(1), kpi.unit, kpi.detail]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `emaar-kpis-${dateRange}-${sector}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6" dir="rtl">
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#E5D5BF] bg-gradient-to-l from-[#3D2317] via-[#2D1B0E] to-[#1A0F0A] px-6 py-7 text-white shadow-lg"
        >
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold text-[#E8B67A]">مؤشرات المنصة</p>
              <h1 className="mt-2 text-3xl font-black">ملخص المؤشرات الوطني</h1>
              <p className="mt-2 text-sm text-[#D7C7B8]">
                نظرة مركّزة على الأضرار والمشاريع والميزانيات والتحقق
              </p>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B87333] px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#D2691E]"
            >
              <Download className="h-4 w-4" />
              تصدير CSV
            </button>
          </div>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="flex flex-col gap-4 rounded-2xl border border-[#E5D5BF] bg-white p-4 shadow-sm md:flex-row md:items-end"
          aria-label="فلاتر ملخص المؤشرات"
        >
          <label className="flex-1 text-sm font-bold text-[#2D1B0E]">
            الفترة الزمنية
            <select
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value as DateRange)}
              className="mt-2 w-full rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] px-3 py-2.5 text-sm outline-none focus:border-[#B87333]"
            >
              {Object.entries(dateRangeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="flex-1 text-sm font-bold text-[#2D1B0E]">
            القطاع
            <select
              value={sector}
              onChange={(event) => setSector(event.target.value as Sector)}
              className="mt-2 w-full rounded-xl border border-[#E5D5BF] bg-[#FAF3E8] px-3 py-2.5 text-sm outline-none focus:border-[#B87333]"
            >
              {Object.entries(sectorLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </motion.section>

        <section
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
          aria-label="بطاقات المؤشرات"
        >
          {kpis.map((kpi, index) => {
            const Icon = kpi.icon;
            return (
              <motion.article
                key={kpi.label}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + index * 0.035 }}
                className="rounded-2xl border border-[#E5D5BF] bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#96754F]">{kpi.label}</p>
                    <p className="mt-3 text-xl font-black text-[#2D1B0E]">
                      {formatMetric(kpi.value, kpi.unit)}
                    </p>
                  </div>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FAF3E8] text-[#6B3A1F]">
                    <Icon className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 text-xs text-[#96754F]">{kpi.detail}</p>
              </motion.article>
            );
          })}
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="rounded-2xl border border-[#E5D5BF] bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-bold text-[#2D1B0E]">المشاريع حسب القطاع</h2>
            <p className="mt-1 text-xs text-[#96754F]">توزيع المشاريع ضمن الفترة المختارة</p>
            <div className="mt-5 h-[320px]" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectorChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5D5BF" />
                  <XAxis dataKey="sector" stroke="#96754F" />
                  <YAxis stroke="#96754F" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="projects" name="المشاريع" fill="#B87333" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
            className="rounded-2xl border border-[#E5D5BF] bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-bold text-[#2D1B0E]">تطور الميزانية شهرياً</h2>
            <p className="mt-1 text-xs text-[#96754F]">قيمة الميزانية بالمليار دولار</p>
            <div className="mt-5 h-[320px]" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={budgetChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5D5BF" />
                  <XAxis dataKey="month" stroke="#96754F" />
                  <YAxis stroke="#96754F" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="budget"
                    name="الميزانية"
                    stroke="#6B3A1F"
                    strokeWidth={3}
                    dot={{ fill: '#B87333', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.article>
        </section>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.39 }}
          className="rounded-2xl border border-[#E5D5BF] bg-white p-5 shadow-sm"
        >
          <h2 className="text-lg font-bold text-[#2D1B0E]">توزيع الأضرار حسب المنطقة</h2>
          <p className="mt-1 text-xs text-[#96754F]">النسبة المئوية للأضرار المسجلة</p>
          <div className="mt-5 h-[360px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={damageChartData}
                  dataKey="value"
                  nameKey="region"
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={120}
                  paddingAngle={3}
                >
                  {damageChartData.map((entry) => (
                    <Cell key={entry.region} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      </div>
    </MainLayout>
  );
}
