/** Shared tooltip body for Recharts: text stays in text colors, a small swatch carries the series identity. */
export default function ChartTooltip({ active, payload, label, labelFormatter = (l) => l }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-medium text-slate-800">{labelFormatter(label, payload)}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-slate-600">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          <span>{p.name}</span>
          <span className="ml-auto pl-3 font-medium tabular-nums text-slate-900">{p.value}</span>
        </div>
      ))}
    </div>
  );
}
