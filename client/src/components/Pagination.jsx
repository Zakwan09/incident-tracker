export default function Pagination({ page, pages, total, onChange }) {
  if (total === 0) return null;
  const btn = 'rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-100';
  return (
    <div className="flex items-center justify-between pt-4 text-sm text-slate-500">
      <span>{total} incident{total === 1 ? '' : 's'}</span>
      <div className="flex items-center gap-2">
        <button className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
        <span>Page {page} of {pages}</span>
        <button className={btn} disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
      </div>
    </div>
  );
}
