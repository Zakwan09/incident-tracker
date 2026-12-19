import { Link } from 'react-router-dom';
import { formatDateTime, timeAgo } from '../../utils/format';

export default function ActivityFeed({ items }) {
  if (items.length === 0) return <p className="text-sm text-slate-500">No activity yet.</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((a) => (
        <li key={a._id} className="py-2.5 text-sm">
          <Link to={`/incidents/${a.incidentId}`} className="font-medium text-slate-800 hover:text-indigo-600">
            {a.incidentTitle}
          </Link>
          <p className="text-slate-600">{a.message}</p>
          <p className="text-xs text-slate-400">
            {a.authorName} · <span title={formatDateTime(a.createdAt)}>{timeAgo(a.createdAt)}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
