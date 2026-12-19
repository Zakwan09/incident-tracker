import { formatDateTime, timeAgo } from '../utils/format';

const DOT = {
  created: 'bg-indigo-500',
  status_change: 'bg-sky-500',
  assignment: 'bg-violet-500',
  comment: 'bg-slate-400',
};

export default function Timeline({ entries }) {
  // Newest first, so the latest update is at the top.
  const sorted = [...entries].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return (
    <ol className="relative space-y-5 border-l border-slate-200 pl-6">
      {sorted.map((e) => (
        <li key={e._id} className="relative">
          <span className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${DOT[e.type]}`} />
          <div className="text-xs text-slate-500">
            <span className="font-medium text-slate-700">{e.author?.name ?? 'Deleted user'}</span>
            {' · '}
            <span title={formatDateTime(e.createdAt)}>{timeAgo(e.createdAt)}</span>
          </div>
          <p className={`mt-0.5 whitespace-pre-wrap text-sm ${e.type === 'comment' ? 'text-slate-800' : 'text-slate-600 italic'}`}>
            {e.message}
          </p>
        </li>
      ))}
    </ol>
  );
}
