import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Clock, ArrowRight, UploadCloud, AlertTriangle, CheckCircle, Send } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface FieldTaskDetailsPageProps {
  userRole: UserRole;
}

export default function FieldTaskDetailsPage({ userRole }: FieldTaskDetailsPageProps) {
  const { id } = useParams();
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [damageLevel, setDamageLevel] = useState('major');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitted(true);
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link to="/field-tasks" className="p-2 hover:bg-slate-100 rounded-lg transition">
            <ArrowRight className="h-5 w-5 text-slate-600" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-slate-800">تفاصيل المهمة {id}</h1>
            <p className="text-slate-500 mt-1">حي الجلوم - حلب</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <h3 className="text-lg font-bold text-slate-800 mb-4">معلومات المهمة</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">رقم المهمة:</span>
                  <span className="font-bold text-slate-800">{id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">سبب التحقق:</span>
                  <span className="font-bold text-amber-600">درجة الثقة منخفضة (52%)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">الموعد النهائي:</span>
                  <span className="font-bold text-slate-800">2026-02-15</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">الإحداثيات:</span>
                  <span className="font-bold text-slate-800">36.21, 37.14</span>
                </div>
              </div>
            </Card>

            <Card className="h-64 flex items-center justify-center bg-slate-100">
              <div className="text-center text-slate-400">
                <MapPin className="h-8 w-8 mx-auto mb-2" />
                <p className="text-sm">خريطة مصغرة للموقع</p>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {reportSubmitted ? (
              <Card className="text-center py-12">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-slate-800 mb-2">تم إرسال التقرير بنجاح</h3>
                <p className="text-slate-500">سيتم مراجعة التقرير من قبل المهندس المدني واعتماده.</p>
                <Link to="/field-tasks" className="inline-block mt-6 text-[#F59E0B] font-bold hover:underline">
                  العودة إلى قائمة المهام
                </Link>
              </Card>
            ) : (
              <Card>
                <h3 className="text-lg font-bold text-slate-800 mb-4">تقرير التحقق الميداني</h3>
                
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Upload Photos */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">صور ميدانية</label>
                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-[#F59E0B] transition cursor-pointer bg-slate-50">
                      <UploadCloud className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm text-slate-600">اسحب الصور هنا أو انقر للتحميل</p>
                      <p className="text-xs text-slate-400 mt-1">JPG, PNG — الحد الأقصى 10 MB</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">درجة الضرر الفعلية</label>
                    <select
                      value={damageLevel}
                      onChange={(e) => setDamageLevel(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                    >
                      <option value="no_damage">سليم</option>
                      <option value="minor">متضرر طفيف</option>
                      <option value="major">متضرر كبير</option>
                      <option value="destroyed">مدمر كلياً</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">ملاحظات أمنية (اختياري)</label>
                    <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg mb-2">
                      <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800">وجود ألغام أو مخلفات حربية قد يعيق العمل. يرجى تسجيل أي مخاطر.</p>
                    </div>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#F59E0B] focus:border-transparent"
                      placeholder="مثال: يوجد ألغام بالقرب من المبنى، لم أتمكن من الاقتراب..."
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    <Send className="h-5 w-5" />
                    إرسال التقرير للمهندس
                  </Button>
                </form>
              </Card>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}