import { useState } from 'react';
import { ChartNoAxesCombined, History, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { checkAHP, criteria, methods, pairs, preview, profiles, projects, sum } from './expertPreviewModel';

const field = 'mt-1 w-full min-w-0 rounded-xl border border-line bg-paper px-3 py-2 text-sm font-medium';
const panel = 'min-w-0 space-y-4 rounded-2xl border border-line bg-paper p-4 shadow-sm sm:p-5';
const money = (value: number) => '$' + value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const levels = ['عاجل', 'مرتفع', 'متوسط', 'منخفض'];
const colors = ['bg-rose-50 text-negative', 'bg-orange-50 text-caution', 'bg-blue-50 text-informative', 'bg-slate-100 text-muted'];
const sectors: Record<string, string> = {
  health: 'الصحة', education: 'التعليم', housing: 'الإسكان', power: 'الكهرباء',
  food: 'الغذاء', roads: 'الطرق', water: 'المياه',
};

function defaults(project: typeof projects[number]) {
  const profile = profiles.find(p => p.code === project.default_profile)!;
  return { project, profile, method: 'optimal', budget: String(project.default_budget),
    mode: 'profile', direct: profile.weights.map(String), answers: pairs.map(() => 1) };
}
type Settings = ReturnType<typeof defaults>;

export default function ExpertPreview() {
  const [settings, setSettings] = useState(() => defaults(projects[0]));
  const [history, setHistory] = useState<Settings[]>([]);
  const { project, profile, mode, answers, direct, method } = settings;
  const update = (patch: Partial<Settings>) => setSettings({ ...settings, ...patch });
  const ahp = checkAHP(answers);
  const weights = mode === 'profile' ? profile.weights : mode === 'direct' ? direct.map(Number) : ahp.weights;
  const budget = Number(settings.budget);
  const total = sum(weights);
  const error = !Number.isFinite(budget) || budget <= 0 ? 'أدخل ميزانية أكبر من صفر.'
    : mode === 'direct' && (direct.includes('') || weights.some(v => v < 0 || v > 100) || Math.abs(total - 100) > 0.000001)
      ? 'أدخل ستة أوزان بين 0 و100 بحيث يكون مجموعها 100%.'
      : mode === 'ahp' && ahp.cr >= 0.1 ? 'المقارنات غير متسقة. عدّلها حتى تنخفض نسبة الاتساق عن 0.10.' : '';

  return <section dir="rtl" className="space-y-5 pb-8">
    <header className="page-banner">
      <div className="hero-copy"><div>
        <span className="font-bold text-[#ffce87]">النظام الخبير · معاينة محلية 0.3</span>
        <h1>ترتيب أولويات إعادة الإعمار</h1>
        <p>قارن الأصول وجرّب توزيع الميزانية على بيانات تجريبية. لا تُرسل النتائج للاعتماد.</p>
      </div></div>
    </header>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.55fr)]">
      <div className={panel}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2"><SlidersHorizontal size={19}/> إعدادات الخطة</h2>
          <button className="flex items-center gap-1 text-sm font-bold text-brand" onClick={() => setSettings(defaults(project))}>
            <RotateCcw size={15}/> استعادة
          </button>
        </div>
        <label className="block font-bold">المشروع
          <select className={field} value={project.id} onChange={e => setSettings(defaults(projects.find(p => p.id === Number(e.target.value))!))}>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <p className="text-sm text-muted">{project.assets.length} أصول · {project.n_approved} معتمدة إدارياً</p>
        <label className="block font-bold">الميزانية بالدولار
          <input className={field} dir="ltr" type="number" min="0.01" step="0.01" value={settings.budget}
            onChange={e => update({ budget: e.target.value })}/>
        </label>
        <label className="block font-bold">طريقة توزيع الميزانية
          <select className={field} value={method} onChange={e => update({ method: e.target.value })}>
            {methods.map(m => <option key={m.code} value={m.code}>{m.name_ar}</option>)}
          </select>
        </label>
        <fieldset className="space-y-3 border-t border-line pt-3">
          <legend className="font-bold">أوزان المعايير</legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-canvas p-1">
            {[['profile','جاهزة'], ['direct','يدوية'], ['ahp','مقارنات AHP']].map(([key, label]) =>
              <button key={key} aria-pressed={mode === key} onClick={() => update({ mode: key })}
                className="rounded-lg py-2 text-sm font-bold aria-pressed:bg-brand aria-pressed:text-white">{label}</button>)}
          </div>
          {mode === 'profile' && <select aria-label="ملف الأوزان" className={field} value={profile.code}
            onChange={e => {
              const next = profiles.find(p => p.code === e.target.value)!;
              update({ profile: next, direct: next.weights.map(String) });
            }}>
            {profiles.map(p => <option key={p.code} value={p.code}>{p.name_ar}</option>)}
          </select>}
          {mode === 'ahp' && <>
            <details className="rounded-xl border border-line p-3 text-sm">
              <summary className="font-bold text-brand">تعديل المقارنات الثنائية ({pairs.length})</summary>
              {pairs.map(([i, j], k) => {
                const a = criteria[i].name_ar, b = criteria[j].name_ar;
                return <label key={k} className="mt-3 block">{a} مقابل {b}
                  <select className={field} value={answers[k]} onChange={e => update({ answers: answers.with(k, Number(e.target.value)) })}>
                    <option value={1}>متساويان</option>
                    {[3, 5, 7, 9].map((n, idx) => {
                      const label = ['أهم قليلاً','أهم بوضوح','أهم بكثير','أهم بشكل مطلق'][idx];
                      return <optgroup key={n} label={label}>
                        <option value={n}>{a} {label} ({n})</option>
                        <option value={1/n}>{b} {label} ({n})</option>
                      </optgroup>;
                    })}
                  </select>
                </label>;
              })}
            </details>
            <p className="text-sm">نسبة الاتساق (CR) <b dir="ltr">{ahp.cr.toFixed(4)}</b> · {ahp.cr < 0.1 ? 'مقبولة' : 'تحتاج مراجعة'}</p>
          </>}
          {criteria.map((c, i) => <div key={c.code} className="flex items-center gap-2 text-sm">
            <span className="w-32 shrink-0">{c.name_ar}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
              <div className="h-full rounded-full bg-brand" style={{ width: Math.max(0, Math.min(100, weights[i])) + '%' }}/>
            </div>
            {mode === 'direct' ? <input aria-label={c.name_ar + ' بالمئة'} className="w-20 rounded-lg border border-line p-1" type="number"
              min={0} max={100} step="any" value={direct[i]} onChange={e => update({ direct: direct.with(i, e.target.value) })}/>
              : <b dir="ltr">{weights[i]}%</b>}
          </div>)}
          {mode === 'direct' && <p className="font-bold">المجموع <b dir="ltr">{Number(total.toFixed(4))}%</b></p>}
        </fieldset>
        <button className="w-full rounded-xl bg-brand py-3 font-bold text-white" disabled={!!error}
          onClick={() => setHistory([settings, ...history.filter(h => h !== settings)].slice(0, 10))}>
          {history.includes(settings) ? 'محفوظة في سجل الجلسة' : 'حفظ المعاينة في سجل الجلسة'}
        </button>
        {history.length > 0 && <div className="space-y-2">
          <h3 className="flex items-center gap-2"><History size={17}/> آخر المعاينات</h3>
          {history.map((h, i) => <button key={i} className="block w-full rounded-lg bg-canvas p-2 text-start text-sm"
            onClick={() => setSettings(h)}>{history.length-i} · {h.project.name} · <bdi>{money(Number(h.budget))}</bdi> · {h.method}</button>)}
          <small>يُمسح السجل عند مغادرة الصفحة.</small>
        </div>}
      </div>
      {error ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 font-bold text-negative">{error}</p>
        : <Results key={project.id} project={project} weights={weights} budget={budget} method={method}/>}
    </div>
  </section>;
}

function Results({ project, weights, budget, method }: {
  project: Settings['project']; weights: number[]; budget: number; method: string;
}) {
  const { rows, comparison } = preview(project, weights, budget);
  const plan = comparison.find(p => p.code === method)!;
  const [filter, setFilter] = useState('all');
  const ranked = rows.filter(a => a.score !== null);
  const visible = rows.filter(a => filter === 'all' || (filter === 'selected' ? plan.selected.includes(a) : a.score === null));
  return <div className="min-w-0 space-y-4">
    <section className={panel}>
      <h2 className="flex items-center gap-2"><ChartNoAxesCombined size={21}/> توزيع الميزانية</h2>
      <div aria-live="polite" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[['المخصّص', money(plan.spent)], ['المتبقي', money(budget - plan.spent)], ['ضمن الخطة', plan.selected.length + ' / ' + rows.length]].map(([label, value]) =>
          <div className="rounded-xl bg-canvas p-3" key={label}>
            <span className="block text-sm text-muted">{label}</span>
            <b dir="ltr" className="inline-block text-lg text-brand-deep [overflow-wrap:anywhere]">{value}</b>
          </div>)}
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-canvas">
        <div className="h-full rounded-full bg-brand" style={{ width: (100 * plan.spent / budget) + '%' }}/>
      </div>
      <p className="text-sm text-muted">{ranked.length} أصول مرتّبة · {rows.filter(a => a.ready).length} جاهزة للبدء. تخصيص التمويل لا يعني الجاهزية للتنفيذ.</p>
      {method === 'knapsack' && <p className="rounded-lg bg-orange-50 p-3 text-sm text-caution">للمقارنة فقط. تتجاهل هذه الطريقة الاعتماديات وتقرّب التكاليف لأعلى بوحدات 10,000 دولار.</p>}
      <details>
        <summary className="font-bold text-brand">مقارنة طرق التوزيع</summary>
        {comparison.map(p => <div key={p.code} className="mt-2 flex flex-wrap justify-between gap-1 border-t border-line pt-2 text-sm">
          <b>{p.name_ar}</b><span>{p.selected.length} أصول · {p.points} نقطة · <bdi>{money(p.spent)}</bdi></span>
        </div>)}
      </details>
    </section>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>ترتيب الأصول</h2>
        <select aria-label="تصفية الأصول" className="rounded-xl border border-line p-2 text-sm" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">جميع الأصول</option><option value="selected">ضمن الخطة</option><option value="unscored">غير مرتّبة</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {levels.map((level, i) => <span key={level} className={'rounded-full px-3 py-1 text-sm font-bold ' + colors[i]}>
          {level} · {ranked.filter(a => a.tier === i).length}
        </span>)}
      </div>
      {!visible.length && <p>لا توجد أصول تطابق التصفية الحالية.</p>}
      {visible.map(a => <details key={a.asset_id} className="rounded-xl border border-line p-3 open:border-brand">
        <summary>
          <span className="font-bold">{a.score !== null && <span className="me-2 text-brand">{rows.indexOf(a)+1}.</span>}{a.name}</span>
          <span className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            {a.tier !== null && <b className={'rounded-lg px-2 py-1 ' + colors[a.tier]}>{levels[a.tier]} · {a.score} نقطة</b>}
            {a.cost_likely_usd != null && <bdi>{money(a.cost_likely_usd)}</bdi>}
            {plan.selected.includes(a) && <b className="rounded-lg bg-brand-soft px-2 py-1 text-brand">ضمن الخطة</b>}
          </span>
          <span className="mt-2 block text-sm text-muted">{a.statusLabel}</span>
        </summary>
        <div className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
          {a.score !== null && <>
            <h3>مساهمة المعايير</h3>
            {a.parts.map((v, i) => <div className="flex justify-between gap-2" key={i}>
              <span>{criteria[i].name_ar}</span><bdi dir="ltr">{a.criteria[i]} × {weights[i]}% = {Number(v.toFixed(2))}</bdi>
            </div>)}
            <p className="font-bold">الدرجة الأساسية {a.base} · تعديل القواعد {a.boost_total} · النتيجة {a.score}</p>
            <p>أقصى تغيّر في الترتيب عند تعديل كل وزن على حدة بنسبة ±20% هو {a.rankChange}.</p>
            {a.boosts.map(b => <p key={b.rule}>{b.rule} · {b.reason} ({b.points})</p>)}
            {a.urgent_floor && <p>تفرض القاعدة R52 أولوية عاجلة كحد أدنى.</p>}
          </>}
          {a.cost_scenarios_usd && <p>التكلفة المتفائلة <bdi>{money(a.cost_scenarios_usd.optimistic)}</bdi> · عند ارتفاع المخاطر <bdi>{money(a.cost_scenarios_usd.high_risk)}</bdi></p>}
          {a.dependencies.map(d => <p key={d.asset_id} className="text-informative">{d.reason} · {rows.find(r => r.asset_id === d.asset_id)?.name ?? d.asset_id}</p>)}
          {a.tasks.map(t => <p key={t}>• {t}</p>)}
          {a.warnings.map(w => <p key={w} className="font-bold text-caution">{w}</p>)}
        </div>
      </details>)}
    </section>
    <details className={panel}>
      <summary className="font-bold text-brand">فجوات تمويل القطاعات</summary>
      <p className="text-sm text-muted">حصة الضرر ناقص حصة الميزانية المرجعية، بالنقاط المئوية. تظهر إشارة عند تجاوز الفجوة 15 نقطة.</p>
      {project.gaps.map(g => <div key={g.sector} className="flex justify-between gap-2 text-sm">
        <span>{sectors[g.sector]}</span>
        <b dir="ltr" className={g.rule ? 'text-caution' : 'text-muted'}>{g.damage_share}% − {g.budget_share}% = {g.gap} {g.rule && '⚠'}</b>
      </div>)}
    </details>
  </div>;
}
