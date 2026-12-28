import { FieldPhoto } from './VerificationReport';
import { getMyFieldTasks, completeFieldTask } from '../../lib/api';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useParams, Link } from 'react-router-dom';
import { ArrowRight, UploadCloud, AlertTriangle, CheckCircle, Send } from 'lucide-react';
import MainLayout from '../../components/layout/MainLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { UserRole } from '../../types/user.types';

interface FieldTaskDetailsPageProps {
  userRole: UserRole;
}

export default function FieldTaskDetailsPage({ userRole }: FieldTaskDetailsPageProps) {
  const { id } = useParams();
  const { user } = useAuth();
  const [damageLevel, setDamageLevel] = useState('major');
  const [image, setImage] = useState<File>();
  const [imagePath, setImagePath] = useState('');
  const [sending, setSending] = useState(false);
  const [notes, setNotes] = useState('');

  const { data: task, refetch } = useQuery({
    queryKey: ['my-field-tasks', user?.id], queryFn: getMyFieldTasks,
    enabled: Boolean(user?.id), gcTime: 0, refetchInterval: 10000, refetchOnWindowFocus: 'always',
    select: rows => rows.find(row => row.id === id),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || sending || task.status === 'completed') return;
    setSending(true);
    try {
      await completeFieldTask(task.id, { notes: notes.trim(), drone_image_path: imagePath.trim(),
        observed_damage: damageLevel === 'no_damage' ? 'intact' : damageLevel }, image);
      setImage(undefined);
      setNotes('');
      setImagePath('');
      await refetch();
    } catch (error) {
      window.alert(String(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <MainLayout userRole={userRole}>
      <div className="space-y-6">
        <div className="page-banner flex items-center gap-3">
          <Link to="/field-tasks" className="p-2 hover:bg-white/10 rounded-lg transition">
            <ArrowRight className="h-5 w-5 text-white" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-slate-800">تفاصيل المهمة {id}</h1>
            <p className="text-slate-500 mt-1">{task?.location ?? '—'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <h3 className="text-lg font-bold text-slate-800 mb-4">معلومات المهمة</h3>
              <div className="space-y-3 text-sm">
                {task?.recheck_reason && (
                  <p className="whitespace-pre-wrap break-words rounded-xl bg-amber-50 p-3 font-bold text-[#6B3A1F]">
                    إعادة تحقق · سبب الرفض: {task.recheck_reason}
                  </p>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">رقم المهمة:</span>
                  <span className="font-bold text-slate-800">{id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">سبب التحقق:</span>
                  <span className="font-bold text-amber-600">{task?.security_warning || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">الموعد النهائي:</span>
                  <span className="font-bold text-slate-800">{task?.due_date ?? '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">الإحداثيات:</span>
                  <span className="font-bold text-slate-800">{task ? [...task.coordinates].reverse().join(', ') : '—'}</span>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {task?.status === 'completed' ? (
              <Card className="text-center py-12">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-slate-800 mb-2">تم إرسال تقرير التحقق</h3>
                <p className="text-slate-500">سيتم مراجعة التقرير من قبل المهندس المدني واعتماده.</p>
                <Link to="/field-tasks" className="inline-block mt-6 text-[#9D533E] font-bold hover:underline">
                  العودة إلى قائمة المهام
                </Link>
              </Card>
            ) : (
              <Card>
                <h3 className="text-lg font-bold text-slate-800 mb-4">تقرير التحقق الميداني</h3>
                
                <form onSubmit={handleSubmit} className="space-y-5">

                  <FieldPhoto image={image} onChange={setImage} />
                  {!image && <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">مسار صورة التحقق أو رابطها (اختياري)</label>
                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-[#B5654A] transition cursor-pointer bg-slate-50">
                      <UploadCloud className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                      <input dir="ltr" aria-label="مسار صورة التحقق" maxLength={500} value={imagePath}
                        onChange={e => setImagePath(e.target.value)} className="w-full rounded-lg border p-2" />
                    </div>
                  </div>}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">درجة الضرر الفعلية</label>
                    <select
                      value={damageLevel}
                      onChange={(e) => setDamageLevel(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#B5654A] focus:border-transparent"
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
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#B5654A] focus:border-transparent"
                      placeholder="مثال: يوجد ألغام بالقرب من المبنى، لم أتمكن من الاقتراب..."
                    />
                  </div>

                  <Button type="submit" disabled={!task || sending} className="w-full">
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