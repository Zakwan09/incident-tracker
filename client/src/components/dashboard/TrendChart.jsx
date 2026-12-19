import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { AXIS_TEXT, GRID, SERIES } from '../../utils/chartColors';
import { formatDay } from '../../utils/format';

const SERIES_LIST = [
  { key: 'reported', name: 'Reported', color: SERIES.reported },
  { key: 'resolved', name: 'Resolved', color: SERIES.resolved },
];

/**
 * Reported vs resolved per day as grouped bars. Daily counts are small whole numbers, so two lines
 * would often sit on top of each other and hide one series; side-by-side bars never overlap.
 */
export default function TrendChart({ data }) {
  return (
    <>
      <div className="mb-2 flex gap-4 text-xs text-slate-600">
        {SERIES_LIST.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: -20 }} barGap={2} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis
              dataKey="date"
              tickFormatter={formatDay}
              tick={{ fontSize: 11, fill: AXIS_TEXT }}
              tickLine={false}
              axisLine={{ stroke: GRID }}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: AXIS_TEXT }} tickLine={false} axisLine={false} />
            <Tooltip content={<ChartTooltip labelFormatter={formatDay} />} cursor={{ fill: '#f1f5f9' }} />
            {SERIES_LIST.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.name}
                fill={s.color}
                maxBarSize={14}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
