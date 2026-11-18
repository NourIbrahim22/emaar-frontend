import { useParams, Link } from 'react-router-dom';
import { ArrowRight, MapPin, DollarSign, Calendar, Users, TrendingUp, CheckCircle, AlertTriangle } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import type { UserRole } from '../../types/user.types';

interface ProjectDetailsPageProps {
  userRole: UserRole;
}

export default function ProjectDetailsPage({ userRole }: ProjectDetailsPageProps) {
  const { id } = useParams();

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link to="/projects" className="p-2 hover:bg-slate-100 rounded-lg transition">
            <ArrowRight className="h-5 w-5 text-slate-600" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-slate-800">مشروع {id}</h1>
            <p className="text-slate-500 mt-1">إعادة بناء 200 وحدة سكنية</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <p className="text-xs text-slate-500 mb-1">الميزانية</p>
            <p className="text-xl font-bold text-amber-600">12.5M $</p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 mb-1">المصروف</p>
            <p className="text-xl font-bold text-slate-800">7.75M $</p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 mb-1">التقدم</p>
            <p className="text-xl font-bold text-green-600">62%</p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 mb-1">ROI</p>
            <p className="text-xl font-bold text-blue-600">A</p>
          </Card>
        </div>

        <Card>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-bold text-slate-700">نسبة الإنجاز</span>
            <span className="text-sm font-bold text-[#F59E0B]">62%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3">
            <div className="bg-[#F59E0B] h-3 rounded-full" style={{ width: '62%' }}></div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <h3 className="text-lg font-bold text-slate-800 mb-3">تفاصيل المشروع</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                إعادة بناء 200 وحدة سكنية متضررة في حي الوعر، تشمل الهدم الكامل والبناء الجديد مع توصيلات البنية التحتية.
              </p>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-600">حمص - الوعر</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-600">2025-09-01 → 2026-06-30</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-600">3 مهندسين</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <TrendingUp className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-600">ROI: A</span>
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-bold text-slate-800 mb-3">آخر التحديثات</h3>
              <div className="space-y-3">
                {[
                  { date: '2026-02-10', text: 'تم إنجاز 60% من الهيكل الخرساني', type: 'success' },
                  { date: '2026-01-25', text: 'تأخر توريد الحديد بسبب ارتفاع الأسعار', type: 'warning' },
                  { date: '2026-01-15', text: 'بدء أعمال البناء في البلوك A', type: 'info' },
                ].map((update, i) => (
                  <div key={i} className="flex gap-3 text-sm border-r-2 border-slate-200 pr-3">
                    <span className="text-xs text-slate-400 w-20 flex-shrink-0">{update.date}</span>
                    <span className={update.type === 'warning' ? 'text-amber-700' : 'text-slate-700'}>{update.text}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <h3 className="text-lg font-bold text-slate-800 mb-3">الفريق</h3>
              <div className="space-y-2">
                {['م. أحمد الخطيب', 'م. سارة محمود', 'م. خالد العلي'].map((member, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <div className="h-7 w-7 rounded-full bg-[#1B2A4A] flex items-center justify-center text-white text-xs font-bold">
                      {member.charAt(3)}
                    </div>
                    <span className="text-slate-700">{member}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-bold text-slate-800 mb-3">حالة المشروع</h3>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                <span className="text-slate-700">قيد التنفيذ</span>
              </div>
            </Card>

            <button className="w-full py-2.5 bg-[#F59E0B] text-white rounded-lg font-bold hover:bg-[#D97706] transition">
              تصدير حزمة المشروع
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}