import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Globe, Loader2, RefreshCw, X } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import {
  fetchOSMImport, getAdminBoundaries, getOSMImports, type Boundary, type OSMBounds, type OSMLog,
} from '../../lib/api';

const layers = { buildings: 'المباني', roads: 'الطرق' };
const states = { queued: 'في الانتظار', running: 'قيد التنفيذ', completed: 'مكتمل', failed: 'فشل' };
const coordinates = [
  ['min_lat', 'خط العرض الأدنى', 90], ['min_lon', 'خط الطول الأدنى', 180],
  ['max_lat', 'خط العرض الأعلى', 90], ['max_lon', 'خط الطول الأعلى', 180],
] as const;
const field = 'w-full px-3 py-2 border border-[#E5D9CC] rounded-lg bg-white text-sm focus:ring-2 focus:ring-[#D97706] focus:border-transparent';
const warning = 'rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-5 text-amber-900';

interface Props {
  initialRegion?: string;
  onClose: () => void;
  onSuccess: (entry: OSMLog) => void;
  onFailure?: () => void;
}

export function OSMImportModal({ initialRegion, onClose, onSuccess, onFailure }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [regions, setRegions] = useState<Boundary[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    let active = true;
    getAdminBoundaries().then(rows => {
      if (!active) return;
      setRegions(rows);
      setSelected(rows.find(r => r.id === initialRegion || r.p_code === initialRegion)?.id ?? '');
    }).catch(e => { if (active) setError(String(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; modal.close(); };
  }, [initialRegion]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (running) return;
    const data = new FormData(e.currentTarget);
    const bbox = coordinates.map(([key]) => Number(data.get(key))) as OSMBounds;
    if (bbox[0] >= bbox[2] || bbox[1] >= bbox[3]) {
      setError('يجب أن يكون الحد الأدنى أصغر من الحد الأعلى لكل إحداثي.');
      return;
    }
    setError('');
    setRunning(true);
    try {
      const layer = data.get('layer') === 'roads' ? 'roads' : 'buildings';
      const entry = await fetchOSMImport({ p_code: selected, layer, bbox });
      onSuccess(entry);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRunning(false);
      onFailure?.();
    }
  };

  return (
    <dialog ref={ref} dir="rtl" aria-labelledby="osm-title" onCancel={e => {
      e.preventDefault();
      if (!running) onClose();
    }} className="m-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/45">
      <form className="space-y-4" onSubmit={submit}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="osm-title" className="flex items-center gap-2 text-lg font-extrabold text-[#2D1B0E]">
            <Globe className="h-4 w-4" /> استيراد OSM
          </h2>
          <button type="button" aria-label="إغلاق" disabled={running} onClick={onClose}><X className="h-4 w-4" /></button>
        </div>
        <fieldset disabled={running || loading} className="space-y-4">
          <label className="block text-sm font-medium text-[#3E2A20]">
            المنطقة الجغرافية
            <select name="p_code" className={field} required value={selected} onChange={e => setSelected(e.target.value)}>
              <option value="">{!loading && !regions.length ? 'لا توجد مناطق مسجلة' : 'اختر المنطقة'}</option>
              {regions.map(r => <option key={r.id} value={r.id}>{r.governorate_district} · {r.p_code}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-[#3E2A20]">
            الطبقة
            <select name="layer" className={field}>
              {Object.entries(layers).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {coordinates.map(([key, label, limit]) => (
              <label key={key} className="block text-sm font-medium text-[#3E2A20]">
                {label}
                <input className={field} dir="ltr" type="number" step="any" min={-limit} max={limit}
                  required name={key} placeholder={key} />
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className={warning}>{error}</p>}
        <div className="flex gap-3">
          <Button type="submit" disabled={running || loading || !selected}>
            {running && <Loader2 className="h-4 w-4 animate-spin" />}
            {running ? 'جارٍ الاستيراد...' : 'استيراد'}
          </Button>
          <Button variant="ghost" type="button" disabled={running} onClick={onClose}>إلغاء</Button>
        </div>
      </form>
    </dialog>
  );
}

export function OSMHistory({ revision }: { revision: number }) {
  const [rows, setRows] = useState<OSMLog[]>([]);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getOSMImports().then(items => { if (active) setRows(items); })
      .catch(e => { if (active) setError(String(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision, reload]);
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-bold text-[#3E2A20]">سجل استيراد OSM</h2>
        <button aria-label="تحديث سجل الاستيراد" onClick={() => setReload(n => n + 1)} disabled={loading}>
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      {error && <p role="alert" className={warning}>{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm" aria-label="سجل استيراد OSM">
          <thead className="bg-[#FAF6F0] text-[#6B5B4A]">
            <tr>{['الطبقة', 'المنطقة', 'الحالة', 'وقت الاستيراد', 'العناصر المضافة'].map(t =>
              <th className="px-3 py-2" key={t}>{t}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id} className="border-b border-[#E5D9CC]">
                <td className="px-3 py-2">{layers[row.imported_layer] ?? row.imported_layer}</td>
                <td className="px-3 py-2">{row.p_code_name ?? '—'}</td>
                <td className="px-3 py-2">{states[row.status]}</td>
                <td className="px-3 py-2"><time dateTime={row.import_timestamp}>{new Date(row.import_timestamp).toLocaleString('ar-SY')}</time></td>
                <td className="px-3 py-2">{row.features_added_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && !error && !loading && <p className="text-slate-500 mt-1">لا توجد طلبات استيراد</p>}
      </div>
    </Card>
  );
}
