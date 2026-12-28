import {
  Area, Bar, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { AssistantChart, ChartKind } from '../../lib/api';

const kinds: [ChartKind, string][] = [
  ['bar', 'أعمدة'], ['line', 'خطي'], ['area', 'مساحي'], ['pie', 'دائري'], ['donut', 'حلقي'],
];
const colors = ['#B87333', '#6B7A4A', '#6B3A1F', '#E8B67A', '#486C71', '#996055',
  '#A39A51', '#594B70', '#BA5236', '#395444', '#957250', '#765660'];
const number = new Intl.NumberFormat('ar-SY', { maximumFractionDigits: 3 });

export default function AssistantPlot({ chart, onChange }: {
  chart: AssistantChart;
  onChange: (kind: ChartKind) => void;
}) {
  const { type, title, rows } = chart;
  const circular = type === 'pie' || type === 'donut';
  return (
    <figure className="mt-3 border-t border-[#E5D5BF] pt-2 text-[11px] text-[#6B3A1F]">
      <figcaption className="font-bold">{title}</figcaption>
      <div role="group" aria-label="نوع المخطط" className="my-2 flex flex-wrap gap-1">
        {kinds.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={type === key} onClick={() => onChange(key)}
            className="rounded-md border border-[#E5D5BF] px-2 py-1 hover:border-[#B87333] aria-pressed:bg-[#6B3A1F] aria-pressed:text-white">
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
              <CartesianGrid stroke="#E5D5BF" vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickFormatter={(_, i) => String(i + 1)} interval={0} />
              <YAxis width={48} allowDecimals={rows.some(row => !Number.isInteger(row.value))}
                tickFormatter={value => Intl.NumberFormat('en', { notation: 'compact' }).format(value)} />
              <Tooltip labelFormatter={(_, items) => items[0]?.payload?.label} />
              {type === 'bar' && <Bar name={title} dataKey="value" fill="#B87333" radius={[4, 4, 0, 0]} isAnimationActive={false} />}
              {type === 'line' && <Line name={title} dataKey="value" stroke="#6B7A4A" strokeWidth={3} isAnimationActive={false} />}
              {type === 'area' && <Area name={title} dataKey="value" stroke="#B87333" fill="#E8B67A" dot isAnimationActive={false} />}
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
