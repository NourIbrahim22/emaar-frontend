import { useState, useMemo } from 'react';
import { Sliders, RefreshCw, CheckCircle, Award, TrendingUp, Lightbulb } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface PrioritiesPageProps {
  userRole: UserRole;
}

// بيانات وهمية للمناطق
const initialZones = [
  { id: 1, name: 'حي الجلوم - حلب', damage: 0.85, population: 0.9, strategic: 0.7, cost: 0.6, accessibility: 0.5 },
  { id: 2, name: 'حي القدم - دمشق', damage: 0.6, population: 0.75, strategic: 0.6, cost: 0.8, accessibility: 0.4 },
  { id: 3, name: 'حي الوعر - حمص', damage: 0.9, population: 0.65, strategic: 0.8, cost: 0.5, accessibility: 0.7 },
  { id: 4, name: 'حي دوما - ريف دمشق', damage: 0.5, population: 0.6, strategic: 0.5, cost: 0.9, accessibility: 0.6 },
  { id: 5, name: 'حي المدينة - إدلب', damage: 0.7, population: 0.55, strategic: 0.6, cost: 0.7, accessibility: 0.3 },
];

const criteriaLabels = {
  damage: 'شدة الضرر',
  population: 'عدد السكان',
  strategic: 'الأهمية الاستراتيجية',
  cost: 'التكلفة / الفائدة',
  accessibility: 'سهولة الوصول',
};

const criteriaColors = {
  damage: '#EF4444',      
  population: '#3B82F6',  
  strategic: '#8B5CF6',   
  cost: '#F59E0B',        
  accessibility: '#10B981', 
};

type Weights = {
  damage: number;
  population: number;
  strategic: number;
  cost: number;
  accessibility: number;
};

export default function PrioritiesPage({ userRole }: PrioritiesPageProps) {
  const [weights, setWeights] = useState<Weights>({
    damage: 30,
    population: 25,
    strategic: 20,
    cost: 15,
    accessibility: 10,
  });

  const [isRunning, setIsRunning] = useState(false);

  // بيانات التوصيات الذكية
  const recommendations = [
    { id: 1, text: 'نوصي بالبدء بمشروع المياه في حي الجلوم — يخدم 45,000 شخص بتكلفة منخفضة.', type: 'success' },
    { id: 2, text: 'تحذير: خطر ألغام في منطقة حي الوعر قد يؤخر المشروع. يُنصح بتفعيل "التقييم عن بُعد".', type: 'warning' },
    { id: 3, text: 'اقتراح: إعادة توزيع 20% من ميزانية الطرق إلى قطاع الصحة في حي القدم.', type: 'info' },
  ];

  const totalWeight = useMemo(() => {
    return Object.values(weights).reduce((sum, w) => sum + w, 0);
  }, [weights]);

  const handleWeightChange = (key: keyof Weights, value: number) => {
    setWeights(prev => ({ ...prev, [key]: value }));
  };

  const rankedZones = useMemo(() => {
    return initialZones
      .map(zone => {
        const score = (
          (zone.damage * weights.damage) +
          (zone.population * weights.population) +
          (zone.strategic * weights.strategic) +
          (zone.cost * weights.cost) +
          (zone.accessibility * weights.accessibility)
        ) / 100;

        return {
          ...zone,
          score: score,
          contributions: {
            damage: (zone.damage * weights.damage) / 100,
            population: (zone.population * weights.population) / 100,
            strategic: (zone.strategic * weights.strategic) / 100,
            cost: (zone.cost * weights.cost) / 100,
            accessibility: (zone.accessibility * weights.accessibility) / 100,
          }
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [weights]);

  const handleRunAlgorithm = () => {
    if (totalWeight !== 100) {
      alert('يجب أن يكون مجموع الأوزان 100% بالضبط!');
      return;
    }
    setIsRunning(true);
    setTimeout(() => setIsRunning(false), 1500);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">ترتيب الأولويات التخطيطية</h1>
          <p className="text-slate-500 mt-1">عدّل أوزان المعايير لترتيب المناطق حسب أهميتها</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <Card>
              <div className="flex items-center gap-2 mb-6">
                <Sliders className="h-5 w-5 text-[#F59E0B]" />
                <h3 className="text-lg font-bold text-slate-800">أوزان المعايير</h3>
              </div>

              <div className="space-y-5">
                {(Object.keys(weights) as Array<keyof Weights>).map((key) => (
                  <div key={key}>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-medium text-slate-700">
                        {criteriaLabels[key]}
                      </label>
                      <span className="text-sm font-bold text-[#F59E0B]">{weights[key]}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={weights[key]}
                      onChange={(e) => handleWeightChange(key, Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#F59E0B]"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm font-medium text-slate-700">المجموع</span>
                  <span className={`text-lg font-bold ${totalWeight === 100 ? 'text-green-500' : 'text-red-500'}`}>
                    {totalWeight}%
                  </span>
                </div>
                {totalWeight !== 100 && (
                  <p className="text-xs text-red-500 mb-3">
                    ⚠️ يجب أن يكون المجموع 100% (النقص: {100 - totalWeight}%)
                  </p>
                )}
                <Button 
                  onClick={handleRunAlgorithm} 
                  className="w-full"
                  disabled={totalWeight !== 100 || isRunning}
                >
                  {isRunning ? (
                    <><RefreshCw className="h-5 w-5 animate-spin" /> جاري الحساب...</>
                  ) : (
                    <><TrendingUp className="h-5 w-5" /> إعادة ترتيب الأولويات</>
                  )}
                </Button>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-8 space-y-4">
            
            <Card className="bg-gradient-to-br from-amber-50 to-white border-amber-200">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="h-5 w-5 text-[#F59E0B]" />
                <h3 className="text-lg font-bold text-slate-800">التوصيات الذكية</h3>
              </div>
              <div className="space-y-2">
                {recommendations.map((rec) => (
                  <div 
                    key={rec.id} 
                    className={`text-sm p-3 rounded-lg border ${
                      rec.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' :
                      rec.type === 'warning' ? 'bg-red-50 border-red-200 text-red-800' :
                      'bg-blue-50 border-blue-200 text-blue-800'
                    }`}
                  >
                    {rec.text}
                  </div>
                ))}
              </div>
            </Card>

            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">المناطق مرتبة حسب الأولوية</h2>
              <span className="text-sm text-slate-500">آخر تحديث: الآن</span>
            </div>

            {rankedZones.map((zone, index) => (
              <Card key={zone.id} className="relative overflow-hidden">
                <div className="flex items-start gap-4">
                  <div className={`h-12 w-12 rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0 ${
                    index === 0 ? 'bg-[#F59E0B]' : index === 1 ? 'bg-slate-400' : index === 2 ? 'bg-[#B45309]' : 'bg-slate-300'
                  }`}>
                    {index + 1}
                  </div>

                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-bold text-slate-800">{zone.name}</h3>
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-[#F59E0B]" />
                        <span className="text-lg font-bold text-[#F59E0B]">
                          {(zone.score * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 mt-3">
                      {(Object.keys(zone.contributions) as Array<keyof typeof zone.contributions>).map((key) => (
                        <div key={key} className="flex items-center gap-2 text-xs">
                          <span className="w-24 text-slate-500">{criteriaLabels[key]}</span>
                          <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                            <div 
                              className="h-1.5 rounded-full" 
                              style={{ 
                                width: `${zone.contributions[key] * 100}%`,
                                backgroundColor: criteriaColors[key]
                              }}
                            ></div>
                          </div>
                          <span className="w-10 text-left font-medium text-slate-600">
                            {(zone.contributions[key] * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Button variant="ghost" size="sm" className="text-green-600 hover:text-green-700">
                    <CheckCircle className="h-5 w-5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}