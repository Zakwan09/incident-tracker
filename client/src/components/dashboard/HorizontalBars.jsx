import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { AXIS_TEXT, SINGLE_SERIES } from '../../utils/chartColors';

/**
 * Horizontal bars for a short list of labelled counts.
 * rows: [{ label, value, color?, onClick? }]. Bars without their own color use the single-series color.
 */
export default function HorizontalBars({ rows, valueName = 'Open incidents', labelWidth = 110 }) {
  const height = Math.max(rows.length * 36, 72);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }} barCategoryGap={8}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="label"
            width={labelWidth}
            tick={{ fontSize: 12, fill: '#334155' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
          <Bar
            dataKey="value"
            name={valueName}
            barSize={16}
            radius={[0, 4, 4, 0]}
            minPointSize={2}
            isAnimationActive={false}
            onClick={(entry) => (entry?.payload ?? entry)?.onClick?.()}
          >
            {rows.map((r) => (
              <Cell key={r.label} fill={r.color || SINGLE_SERIES} cursor={r.onClick ? 'pointer' : 'default'} />
            ))}
            <LabelList dataKey="value" position="right" fontSize={12} fill={AXIS_TEXT} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
