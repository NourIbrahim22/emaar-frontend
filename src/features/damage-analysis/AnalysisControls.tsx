import { useState } from 'react';
import { Download } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import type { Estimate } from '../../lib/api';
import { confidenceLabels, type useAnalysis } from './useAnalysis';

const amount = new Intl.NumberFormat('ar-SY', { maximumFractionDigits: 2 });
const quantity = new Intl.NumberFormat('ar-SY', { maximumFractionDigits: 7 });

export function CostCard({ cost }: { cost: Estimate }) {
  return (
    <Card className="!rounded-[22px] !border-[#E5D5BF] !p-5 shadow-sm sm:!p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <h2 className="text-base font-extrabold text-[#2D1B0E]">التكلفة التقديرية</h2>
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
          درجة الثقة · {confidenceLabels[cost.confidence]}
        </span>
      </div>
      {cost.items.length === 0 ? <p>لا توجد أسعار مواد محدثة</p> : (
        <div className="space-y-3">
          {cost.items.length < 6 && <p className="text-xs font-bold text-[#96754F]">التقدير يشمل المواد المسعّرة فقط</p>}
          <table className="w-full text-right text-xs">
            <thead><tr><th>المادة</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead>
            <tbody>{cost.items.map(row => (
              <tr key={row.material}>
                <td>{row.material}</td><td>{quantity.format(row.quantity)} {row.unit}</td>
                <td>{amount.format(row.unit_price)}</td><td>{amount.format(row.total)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#2D1B0E]" data-total={cost.total_cost}>
        الإجمالي · {amount.format(cost.total_cost)}
      </p>
    </Card>
  );
}

export function ReviewControls({ analysis }: { analysis: ReturnType<typeof useAnalysis> }) {
  const { result, review, busy, exportFile } = analysis;
  const [text, setText] = useState('');
  const [reopening, setReopening] = useState(false);
  const [reason, setReason] = useState('');
  if (!result) return null;
  const canReopen = ['approved', 'revision_requested', 'field_verification'].includes(result.status);
  const closeReopen = () => {
    setReason('');
    setReopening(false);
  };
  return (
    <Card className="!rounded-[22px] !border-[#E5D5BF] !p-5 shadow-sm sm:!p-6">
      <div className="space-y-3">
        <input aria-label="ملاحظات المراجعة" placeholder="ملاحظات التعديل"
          className="h-11 w-full rounded-xl border border-[#E5D5BF] bg-white px-3 text-xs font-semibold text-[#2D1B0E] outline-none transition focus:border-[#B87333] focus:ring-2 focus:ring-[#B87333]/20"
          value={text} onChange={event => setText(event.target.value)} />
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={busy || result.status === 'approved' || !result.damage_level}
            onClick={() => void review('approve')}>اعتماد</Button>
          <Button variant="secondary" disabled={busy || !text.trim()}
            onClick={async () => { if (await review('request-revision', { notes: text })) setText(''); }}>
            طلب تعديل
          </Button>
          {canReopen && !reopening && (
            <Button variant="secondary" disabled={busy} onClick={() => setReopening(true)}>إعادة فتح</Button>
          )}
          <Button variant="secondary" disabled={busy}
            onClick={() => void review('verify', { verified: !result.verified })}>
            {result.verified ? 'إلغاء التحقق' : 'تأكيد التحقق'}
          </Button>
        </div>
        {canReopen && reopening && (
          <form className="space-y-3" onSubmit={async event => {
            event.preventDefault();
            if (reason.trim() && await review('reopen', { reason: reason.trim() })) closeReopen();
          }}>
            <input autoFocus required aria-label="سبب إعادة الفتح" placeholder="سبب إعادة الفتح"
              className="h-11 w-full rounded-xl border border-[#E5D5BF] bg-white px-3 text-xs font-semibold text-[#2D1B0E] outline-none transition focus:border-[#B87333] focus:ring-2 focus:ring-[#B87333]/20"
              value={reason} disabled={busy} onChange={event => setReason(event.target.value)} />
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" variant="secondary" disabled={busy || !reason.trim()}>تأكيد إعادة الفتح</Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={closeReopen}>إلغاء</Button>
            </div>
          </form>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" onClick={() => void exportFile('csv')}><Download className="h-4 w-4" /> CSV</Button>
          <Button variant="ghost" onClick={() => void exportFile('geojson')}><Download className="h-4 w-4" /> GeoJSON</Button>
        </div>
      </div>
    </Card>
  );
}
