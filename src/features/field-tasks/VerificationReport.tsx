import { useEffect, useRef, useState } from 'react';
import { completeFieldTask } from '../../lib/api';
import Button from '../../components/ui/Button';

const fieldStyle = 'mt-2 w-full rounded-xl border border-[#E5D5BF] bg-white p-3 text-sm text-[#2D1B0E] focus:border-[#B87333]';

export function FieldPhoto({ image, onChange }: { image?: File; onChange: (file?: File) => void }) {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!image) return;
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  return (
    <div className="space-y-2">
      <label className="block text-sm font-bold text-[#6B4A2E]">رفع صورة التحقق (اختياري)
        <input type="file" accept="image/jpeg,image/png,image/webp"
          className={fieldStyle + ' file:me-3 file:rounded-lg file:border-0 file:bg-[#FAF3E8] file:p-2 file:text-[#6B3A1F]'}
          onChange={e => {
            const file = e.target.files?.[0];
            if (file && (file.size > 10 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
              e.target.value = '';
              setError('اختر صورة JPG أو PNG أو WEBP بحجم لا يتجاوز 10 ميغابايت.');
              onChange();
              return;
            }
            setError('');
            onChange(file);
          }} />
      </label>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      {image && <div className="flex items-center gap-3">
        <img src={preview || undefined} className="h-20 w-28 rounded-xl object-cover" alt="معاينة صورة التحقق" />
        <button type="button" className="text-xs font-bold text-[#9D533E]" onClick={e => {
          const input = e.currentTarget.closest('form')?.querySelector<HTMLInputElement>('input[type=file]');
          if (input) input.value = '';
          onChange();
        }}>إزالة الصورة</button>
      </div>}
    </div>
  );
}

export function VerificationReport({ taskId, location, close, sent }: {
  taskId: string; location: string; close: () => void; sent: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [notes, setNotes] = useState('');
  const [image, setImage] = useState<File>();
  const [observed, setObserved] = useState('');
  const [path, setPath] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog ref={dialog} dir="rtl" aria-label="تقرير التحقق الميداني"
      onCancel={e => { e.preventDefault(); if (!sending) close(); }}
      className="m-auto w-[min(92vw,460px)] rounded-2xl border border-[#E5D5BF] bg-white p-6 text-[#2D1B0E] shadow-xl backdrop:bg-black/40">
      <form className="space-y-4 text-sm font-bold" onSubmit={async e => {
        e.preventDefault();
        if (!notes.trim() || sending) return;
        setSending(true);
        setError('');
        try {
          await completeFieldTask(taskId, { notes: notes.trim(), drone_image_path: path.trim(), observed_damage: observed }, image);
          sent();
        } catch (err) {
          setError(String(err));
          setSending(false);
        }
      }}>
        <h2 className="text-lg font-extrabold">تقرير التحقق الميداني · {location}</h2>
        <label className="block">ملاحظات ميدانية
          <textarea required rows={4} className={fieldStyle} value={notes} onChange={e => setNotes(e.target.value)} />
        </label>
        <label className="block">درجة الضرر الفعلية
          <select className={fieldStyle} value={observed} onChange={e => setObserved(e.target.value)}>
            <option value="">غير محددة</option><option value="intact">سليم</option>
            <option value="minor">ضرر طفيف</option><option value="major">ضرر كبير</option>
            <option value="destroyed">مدمر</option>
          </select>
        </label>
        <FieldPhoto image={image} onChange={setImage} />
        {!image && <label className="block">مسار الصورة أو رابطها (اختياري)
          <input dir="ltr" maxLength={500} className={fieldStyle} value={path} onChange={e => setPath(e.target.value)} />
        </label>}
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <div className="flex gap-3">
          <Button type="submit" disabled={sending || !notes.trim()} className="flex-1 !bg-gradient-to-l !from-[#B87333] !to-[#6B3A1F]">إرسال</Button>
          <Button type="button" disabled={sending} variant="ghost" onClick={close}>إلغاء</Button>
        </div>
      </form>
    </dialog>
  );
}
