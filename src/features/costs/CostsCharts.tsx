import { motion } from 'framer-motion';
import { Package, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Card from '../../components/ui/Card';

export interface CostBreakdownEntry {
  name: string;
  value: number;
  color: string;
}

export interface ScenarioEntry {
  name: string;
  cost: number;
  color: string;
}

interface CostsChartsProps {
  costBreakdown: CostBreakdownEntry[];
  scenarioData: ScenarioEntry[];
  totalCost: number;
  confidenceRate: number;
  reducedMotion: boolean;
}

const formatCurrency = (value: number) => `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)} $`;

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.36 } },
};

export default function CostsCharts({
  costBreakdown,
  scenarioData,
  totalCost,
  confidenceRate,
  reducedMotion,
}: CostsChartsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <motion.div variants={cardVariants}>
        <Card className="h-full !rounded-[22px] !border-[#F5EFE7] shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#7B5B4A]">توزيع الميزانية</p>
              <h2 className="mt-1 text-base font-extrabold text-[#3E2A20]">تفصيل مكونات التكلفة</h2>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FAF6F0] text-[#4D5938]">
              <Package className="h-5 w-5" />
            </span>
          </div>
          <div className="relative h-[230px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={costBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={66}
                  outerRadius={92}
                  paddingAngle={4}
                  cornerRadius={5}
                  isAnimationActive={!reducedMotion}
                  animationDuration={950}
                  stroke="none"
                >
                  {costBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value))}
                  contentStyle={{
                    border: '1px solid #F5EFE7',
                    borderRadius: '12px',
                    direction: 'rtl',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold text-[#7B5B4A]">الإجمالي</span>
              <span className="mt-1 text-lg font-extrabold tabular-nums text-[#3E2A20]">{formatCurrency(totalCost)}</span>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {costBreakdown.map((category) => {
              const share = totalCost ? Math.round((category.value / totalCost) * 100) : 0;
              return (
                <div key={category.name} className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F0] px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] font-bold text-[#4D5938]">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: category.color }} />
                    {category.name}
                  </span>
                  <span className="text-[10px] font-extrabold tabular-nums text-[#4D5938]">{share}٪</span>
                </div>
              );
            })}
          </div>
        </Card>
      </motion.div>

      <motion.div variants={cardVariants}>
        <Card className="h-full !rounded-[22px] !border-[#F5EFE7] shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#7B5B4A]">تخطيط السيناريوهات</p>
              <h2 className="mt-1 text-base font-extrabold text-[#3E2A20]">مقارنة التكاليف المحتملة</h2>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <div className="h-[270px]" dir="rtl">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={scenarioData}
                layout="vertical"
                margin={{ top: 10, right: 78, bottom: 8, left: 10 }}
                barCategoryGap={24}
              >
                <CartesianGrid horizontal={false} stroke="#F5EFE7" />
                <XAxis
                  type="number"
                  reversed
                  tickFormatter={(value: number) => `${Math.round(value / 1000)}k`}
                  tick={{ fill: '#7B5B4A', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 'dataMax']}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  orientation="right"
                  width={68}
                  tick={{ fill: '#4D5938', fontSize: 11, fontWeight: 700 }}
                  tickMargin={40}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value))}
                  cursor={{ fill: '#FAF6F0', radius: 8 }}
                  contentStyle={{
                    border: '1px solid #F5EFE7',
                    borderRadius: '12px',
                    direction: 'rtl',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="cost"
                  name="التكلفة"
                  radius={[8, 0, 0, 8]}
                  maxBarSize={28}
                  isAnimationActive={!reducedMotion}
                  animationDuration={850}
                >
                  {scenarioData.map((scenario) => (
                    <Cell key={scenario.name} fill={scenario.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 flex flex-wrap justify-between gap-2 text-[10px] text-[#7B5B4A]">
            <span>القيم بالدولار الأمريكي</span>
            <span>النطاق مبني على مستوى الثقة الحالي ({Math.round(confidenceRate * 100)}٪)</span>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
