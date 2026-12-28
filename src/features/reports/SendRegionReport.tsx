import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getReportOptions, sendRegionReport, type DamageSummary } from '../../lib/api';

export function Summary({ data }: { data: DamageSummary }) {
  return (
    <div className="space-y-2 rounded-xl border border-line bg-canvas p-3 text-xs leading-6 text-ink">
      <strong>الأصول المحللة {data.analyzed} من {data.total} · غير المحللة {data.total - data.analyzed}</strong>
      <p>سليم {data.intact} · ضرر طفيف {data.minor} · ضرر كبير {data.major} · مدمّر {data.destroyed}</p>
      <p>مساحة الأصول المتضررة {Number(data.damaged_area).toLocaleString('ar-SY')} م²</p>
    </div>
  );
}

export default function SendRegionReport({ initialRegion = '' }: { initialRegion?: string }) {
  const { user } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState('');
  const [recipient, setRecipient] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const options = useQuery({ queryKey: ['region-report-options', user?.id], queryFn: getReportOptions,
    enabled: open, retry: 1, gcTime: 0 });
  const selected = options.data?.regions.find(row => row.id === region);
  const employee = options.data?.employees.find(row => row.id === recipient);
  const disabled = busy || !employee || !selected?.analyzed || options.isFetching || options.isError;
  async function submit() {
    if (disabled) return;
    setError('');
    setBusy(true);
    try {
      const row = await sendRegionReport({ region, recipient, notes });
      setSent(`تم إرسال تقرير ${row.results.governorate_district} إلى ${employee.username}`);
      setNotes('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذّر إرسال التقرير.');
    } finally {
      setBusy(false);
    }
  }
  const input = 'mt-1 block w-full rounded-lg border border-line bg-white p-2 text-sm text-ink';
  return (
    <>
      <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
        onClick={() => {
          setRegion(initialRegion); setRecipient(''); setError(''); setSent(''); setNotes('');
          setOpen(true); dialog.current?.showModal();
        }}>
        <Send className="h-4 w-4" /> إرسال تقرير الأضرار
      </button>
      <dialog ref={dialog} onClose={() => setOpen(false)} onCancel={e => { if (busy) e.preventDefault(); }}
        dir="rtl" aria-labelledby="send-region-title"
        className="m-auto w-[min(94vw,30rem)] space-y-4 rounded-2xl bg-white p-5 text-right text-sm text-ink shadow-lg backdrop:bg-black/50">
        <h2 id="send-region-title" className="font-bold">إرسال نتائج تحليل الأضرار للموظف</h2>
        {sent ? <p role="status">{sent}</p> : options.isError ? (
          <button onClick={() => void options.refetch()}>تعذّر تحميل البيانات. إعادة المحاولة</button>
        ) : options.isPending ? <p>جارٍ تحميل النتائج…</p> : (
          <fieldset disabled={busy} className="space-y-3">
            <label className="block">المنطقة
              <select className={input} value={region} onChange={e => setRegion(e.target.value)}>
                <option value="">اختر منطقة</option>
                {options.data.regions.map(r => <option key={r.id} value={r.id}>{r.governorate_district} · {r.p_code} ({r.analyzed}/{r.total})</option>)}
              </select>
            </label>
            {!options.data.regions.length && <p>لا توجد مناطق مرتبطة بأصول.</p>}
            {selected && <Summary data={selected} />}
            {selected && selected.analyzed === 0 && <p>لا توجد نتائج تحليل لإرسالها في هذه المنطقة.</p>}
            {selected && selected.analyzed > 0 && selected.analyzed < selected.total && <p>سيُرسل تقرير جزئي بالنتائج المتاحة.</p>}
            <label className="block">الموظف المستلم
              <select className={input} value={recipient} onChange={e => setRecipient(e.target.value)}>
                <option value="">{options.data.employees.length ? 'اختر موظفاً' : 'لا يوجد موظفون نشطون'}</option>
                {options.data.employees.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
              </select>
            </label>
            <label className="block">ملاحظات المهندس (اختياري)
              <textarea className={input} maxLength={4000} value={notes} onChange={e => setNotes(e.target.value)} />
            </label>
            {error && <p role="alert">{error}</p>}
          </fieldset>
        )}
        <div className="flex justify-end gap-2">
          <button disabled={busy} className="rounded-lg border border-line px-4 py-2" onClick={() => dialog.current?.close()}>{sent ? 'إغلاق' : 'إلغاء'}</button>
          {!sent && <button disabled={disabled} onClick={submit} className="rounded-lg bg-gradient-to-l from-[#B87333] to-[#6B3A1F] px-4 py-2 font-bold text-white disabled:opacity-50">{busy ? 'جارٍ الإرسال…' : 'إرسال التقرير'}</button>}
        </div>
      </dialog>
    </>
  );
}
