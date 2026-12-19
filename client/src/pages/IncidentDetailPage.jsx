import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { incidentsApi, usersApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Spinner from '../components/Spinner';
import ErrorState from '../components/ErrorState';
import Timeline from '../components/Timeline';
import { SeverityBadge, StatusBadge } from '../components/Badge';
import { ALLOWED_TRANSITIONS, SEVERITIES, SEVERITY_META, TRANSITION_LABEL } from '../utils/constants';
import { formatDateTime, formatDuration } from '../utils/format';

const inputClass = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [comment, setComment] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: '', description: '' });

  const load = useCallback(async () => {
    setError(null);
    try {
      const [i, u] = await Promise.all([incidentsApi.get(id), usersApi.list()]);
      setIncident(i);
      setUsers(u);
    } catch (err) {
      setError(err);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  /** Runs one API change, shows feedback, and swaps in the incident the server returns. */
  const mutate = async (request, successMessage) => {
    setBusy(true);
    try {
      const updated = await request();
      if (updated) setIncident(updated);
      if (successMessage) toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (status) => {
    const ok = await mutate(() => incidentsApi.changeStatus(id, { status, note: note.trim() || undefined }), `Status set to ${status}`);
    if (ok) setNote('');
  };

  const update = (body, message) => mutate(() => incidentsApi.update(id, body), message);

  const saveDetails = async (e) => {
    e.preventDefault();
    if (!draft.title.trim()) return toast.error('Title cannot be empty');
    if (await update({ title: draft.title.trim(), description: draft.description.trim() }, 'Incident updated')) setEditing(false);
  };

  const addComment = async (e) => {
    e.preventDefault();
    const message = comment.trim();
    if (!message) return;
    // The comment endpoint returns only the new entry, so append it locally.
    const ok = await mutate(async () => {
      const entry = await incidentsApi.comment(id, message);
      setIncident((current) => ({ ...current, timeline: [...current.timeline, entry] }));
    });
    if (ok) setComment('');
  };

  const remove = async () => {
    if (!window.confirm('Delete this incident permanently?')) return;
    const ok = await mutate(() => incidentsApi.remove(id).then(() => null), 'Incident deleted');
    if (ok) navigate('/incidents', { replace: true });
  };

  if (error) {
    return error.status === 404 || error.status === 400 ? (
      <div className="py-16 text-center">
        <p className="text-slate-600">This incident does not exist or was deleted.</p>
        <Link to="/incidents" className="text-indigo-600">Back to incidents</Link>
      </div>
    ) : (
      <ErrorState message={error.message} onRetry={load} />
    );
  }
  if (!incident) return <Spinner />;

  const transitions = ALLOWED_TRANSITIONS[incident.status];

  return (
    <section>
      <Link to="/incidents" className="text-sm text-slate-500 hover:text-indigo-600">← All incidents</Link>

      <div className="mt-3 grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            {editing ? (
              <form onSubmit={saveDetails} className="space-y-3">
                <input className={`${inputClass} text-lg font-semibold`} value={draft.title} maxLength={150}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} aria-label="Title" />
                <textarea className={inputClass} rows={5} value={draft.description} maxLength={5000}
                  onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} aria-label="Description" />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
                  <Button type="submit" disabled={busy}>Save</Button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <h1 className="text-2xl font-semibold">{incident.title}</h1>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" onClick={() => { setDraft({ title: incident.title, description: incident.description }); setEditing(true); }}>
                      Edit
                    </Button>
                    {isAdmin && <Button variant="ghost" className="text-red-600" onClick={remove} disabled={busy}>Delete</Button>}
                  </div>
                </div>
                <div className="mt-2 flex gap-2">
                  <StatusBadge status={incident.status} />
                  <SeverityBadge severity={incident.severity} />
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm text-slate-700">
                  {incident.description || <span className="text-slate-400">No description.</span>}
                </p>
              </>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-4 font-semibold">Timeline</h2>
            <form onSubmit={addComment} className="mb-6 space-y-2">
              <textarea className={inputClass} rows={2} maxLength={2000} placeholder="Add an update for the team…"
                value={comment} onChange={(e) => setComment(e.target.value)} aria-label="Comment" />
              <div className="flex justify-end">
                <Button type="submit" disabled={busy || !comment.trim()}>Post update</Button>
              </div>
            </form>
            <Timeline entries={incident.timeline} />
          </div>
        </div>

        {/* Side column */}
        <aside className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-semibold">Status</h2>
            <textarea className={inputClass} rows={2} maxLength={2000} placeholder="Optional note, e.g. root cause"
              value={note} onChange={(e) => setNote(e.target.value)} aria-label="Status note" />
            <div className="mt-3 flex flex-wrap gap-2">
              {transitions.map((s) => (
                <Button key={s} variant={s === 'resolved' ? 'primary' : 'secondary'} disabled={busy} onClick={() => changeStatus(s)}>
                  {TRANSITION_LABEL[s]}
                </Button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-semibold">Details</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Service</dt>
                <dd className="font-medium">{incident.service?.name ?? 'Deleted service'}</dd>
              </div>
              <div>
                <dt className="text-slate-500"><label htmlFor="severity">Severity</label></dt>
                <dd>
                  <select id="severity" className={inputClass} value={incident.severity} disabled={busy}
                    onChange={(e) => update({ severity: e.target.value }, 'Severity updated')}>
                    {SEVERITIES.map((s) => <option key={s} value={s}>{SEVERITY_META[s].label}</option>)}
                  </select>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500"><label htmlFor="assignee">Assignee</label></dt>
                <dd>
                  <select id="assignee" className={inputClass} value={incident.assignee?._id ?? ''} disabled={busy}
                    onChange={(e) => update({ assignee: e.target.value || null }, 'Assignee updated')}>
                    <option value="">Unassigned</option>
                    {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
                  </select>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Reported by</dt>
                <dd>{incident.reportedBy?.name ?? 'Deleted user'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Reported</dt>
                <dd>{formatDateTime(incident.createdAt)}</dd>
              </div>
              {incident.resolvedAt ? (
                <div>
                  <dt className="text-slate-500">Resolved</dt>
                  <dd>{formatDateTime(incident.resolvedAt)} <span className="text-slate-500">(took {formatDuration(incident.createdAt, incident.resolvedAt)})</span></dd>
                </div>
              ) : (
                <div>
                  <dt className="text-slate-500">Open for</dt>
                  <dd>{formatDuration(incident.createdAt, Date.now())}</dd>
                </div>
              )}
            </dl>
          </div>
        </aside>
      </div>
    </section>
  );
}
