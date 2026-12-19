/**
 * A titled card for a chart, with a "View as table" toggle underneath so the
 * numbers are readable without relying on the chart's colors.
 */
export default function ChartCard({ title, subtitle, table, children, className = '' }) {
  return (
    <div className={`rounded-lg border border-slate-200 bg-white p-5 ${className}`}>
      <h2 className="font-semibold text-slate-800">{title}</h2>
      {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
      {table && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer select-none text-xs text-slate-500 hover:text-slate-700">View as table</summary>
          <table className="mt-2 w-full text-left text-xs">
            <thead className="text-slate-500">
              <tr>{table.columns.map((c) => <th key={c} className="py-1 pr-3 font-medium">{c}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
              {table.rows.map((row, i) => (
                <tr key={i}>{row.map((cell, j) => <td key={j} className="py-1 pr-3">{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}
