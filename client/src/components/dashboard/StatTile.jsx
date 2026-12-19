import { Link } from 'react-router-dom';

/**
 * One headline number. `to` makes the tile a link to the matching filtered list.
 * `alert` marks a value that needs attention: it adds a critical icon and label, never color alone.
 */
export default function StatTile({ label, value, hint, to, alert = false }) {
  const body = (
    <>
      <div className="flex items-center gap-1.5 text-sm text-slate-500">
        {alert && (
          <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center rounded-full bg-[#dc3c3d] text-[10px] font-bold text-white">
            !
          </span>
        )}
        {label}
      </div>
      <div className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">{value}</div>
      {hint && <div className={`mt-1 text-xs ${alert ? 'font-medium text-[#b42318]' : 'text-slate-500'}`}>{hint}</div>}
    </>
  );

  const className = 'block rounded-lg border border-slate-200 bg-white p-4';
  return to ? (
    <Link to={to} className={`${className} transition hover:border-indigo-300 hover:shadow-sm`}>{body}</Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
