import {
  Area, Bar, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { AssistantChart, ChartKind } from '../../lib/api';

const kinds: [ChartKind, string][] = [
  ['bar', 'أعمدة'], ['line', 'خطي'], ['area', 'مساحي'], ['pie', 'دائري'], ['donut', 'حلقي'],
];
const colors = ['#087f81', '#e06027', '#335bc4', '#9342b5', '#ba395c', '#957017',
  '#10855a', '#5362aa', '#bb4c16', '#195770', '#754c93', '#1d7299'];
const number = new Intl.NumberFormat('ar-SY', { maximumFractionDigits: 3 });

export default function AssistantPlot({ chart, onChange }: {
  chart: AssistantChart;
  onChange: (kind: ChartKind) => void;
}) {
  const { type, title, rows } = chart;
  const circular = type === 'pie' || type === 'donut';
  return (
    <figure className="mt-3 border-t border-[#dae4ee] pt-2 text-[11px] text-[#0b425b]">
      <figcaption className="font-bold">{title}</figcaption>
      <div role="group" aria-label="نوع المخطط" className="my-2 flex flex-wrap gap-1">
        {kinds.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={type === key} onClick={() => onChange(key)}
            className="rounded-md border border-[#dae4ee] px-2 py-1 hover:border-[#087f81] aria-pressed:bg-[#0b425b] aria-pressed:text-white">
            {label}
          </button>
        ))}
      </div>
      <div dir="ltr" className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {circular ? (
            <PieChart>
              <Pie data={rows} dataKey="value" nameKey="label" innerRadius={type === 'donut' ? '51%' : 0}
                outerRadius="92%" isAnimationActive={false}>
                {rows.map((row, i) => <Cell key={row.label} fill={colors[i % colors.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          ) : (
            <ComposedChart data={rows} margin={{ left: 0, right: 12, top: 10 }}>
              <CartesianGrid stroke="#dae4ee" vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickFormatter={(_, i) => String(i + 1)} interval={0} />
              <YAxis width={48} allowDecimals={rows.some(row => !Number.isInteger(row.value))}
                tickFormatter={value => Intl.NumberFormat('en', { notation: 'compact' }).format(value)} />
              <Tooltip labelFormatter={(_, items) => items[0]?.payload?.label} />
              {type === 'bar' && <Bar name={title} dataKey="value" fill="#087f81" radius={[4, 4, 0, 0]} isAnimationActive={false} />}
              {type === 'line' && <Line name={title} dataKey="value" stroke="#264dcc" strokeWidth={3} isAnimationActive={false} />}
              {type === 'area' && <Area name={title} dataKey="value" stroke="#087f81" fill="#6ce2c8" dot isAnimationActive={false} />}
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>
      <ol className="space-y-1">
        {rows.map((row, i) => (
          <li key={row.label} className="flex items-center gap-2">
            {circular ? <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />
              : <span>{i + 1}.</span>}
            <span className="flex-1">{row.label}</span>
            <b>{number.format(row.value)}</b>
          </li>
        ))}
      </ol>
    </figure>
  );
}
