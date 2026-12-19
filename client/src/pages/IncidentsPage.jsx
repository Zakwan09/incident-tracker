import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { incidentsApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import useLookups from '../hooks/useLookups';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import ErrorState from '../components/ErrorState';
import Pagination from '../components/Pagination';
import IncidentForm from '../components/IncidentForm';
import { SeverityBadge, StatusBadge } from '../components/Badge';
import { SEVERITIES, SEVERITY_META, STATUSES, STATUS_META } from '../utils/constants';
import { timeAgo } from '../utils/format';

const FILTER_KEYS = ['status', 'severity', 'service', 'assignee', 'q'];
const PAGE_SIZE = 10;
const selectClass = 'rounded-md border border-slate-300 bg-white px-2 py-2 text-sm';

export default function IncidentsPage() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const { services, users } = useLookups();
  // Filters live in the URL, so a filtered view survives refresh and can be shared.
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState({ data: [], pagination: { page: 1, pages: 1, total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState(params.get('q') ?? '');

  const query = params.toString();
  // Counts requests so a slow, older response cannot overwrite a newer one.
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const current = ++requestId.current;
    setStatus('loading');
    try {
      const search = Object.fromEntries(new URLSearchParams(query));
      const data = await incidentsApi.list({ limit: PAGE_SIZE, ...search });
      if (current !== requestId.current) return;
      setResult(data);
      setStatus('ready');
    } catch (err) {
      if (current !== requestId.current) return;
      setError(err.message);
      setStatus('error');
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  // Changing any filter resets to page 1.
  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  };

  const setPage = (page) => {
    const next = new URLSearchParams(params);
    next.set('page', String(page));
    setParams(next);
  };

  const clearFilters = () => {
    setSearch('');
    setParams({});
  };

  const create = async (values) => {
    const incident = await incidentsApi.create(values);
    toast.success('Incident reported');
    navigate(`/incidents/${incident._id}`);
  };

  const closeForm = useCallback(() => setCreating(false), []);
  const hasFilters = FILTER_KEYS.some((k) => params.get(k));

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Incidents</h1>
          <p className="text-sm text-slate-500">Everything reported against your services, newest first.</p>
        </div>
        <Button onClick={() => setCreating(true)}>+ Report incident</Button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form
          className="flex"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter('q', search.trim());
          }}
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or description"
            className="w-64 rounded-l-md border border-slate-300 px-3 py-2 text-sm"
          />
          <button className="rounded-r-md border border-l-0 border-slate-300 bg-white px-3 text-sm hover:bg-slate-100">Search</button>
        </form>
        <select aria-label="Status" className={selectClass} value={params.get('status') ?? ''} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active (not resolved)</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
        </select>
        <select aria-label="Severity" className={selectClass} value={params.get('severity') ?? ''} onChange={(e) => setFilter('severity', e.target.value)}>
          <option value="">All severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{SEVERITY_META[s].label}</option>)}
        </select>
        <select aria-label="Service" className={selectClass} value={params.get('service') ?? ''} onChange={(e) => setFilter('service', e.target.value)}>
          <option value="">All services</option>
          {services.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <select aria-label="Assignee" className={selectClass} value={params.get('assignee') ?? ''} onChange={(e) => setFilter('assignee', e.target.value)}>
          <option value="">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="none">Unassigned</option>
          {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
        </select>
        {hasFilters && <Button variant="ghost" onClick={clearFilters}>Clear filters</Button>}
      </div>

      {status === 'loading' && <Spinner />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}

      {status === 'ready' && result.data.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          {hasFilters ? 'No incidents match these filters.' : 'No incidents reported yet. Quiet day!'}
        </div>
      )}

      {status === 'ready' && result.data.length > 0 && (
        <>
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Incident</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.data.map((i) => (
                  <tr key={i._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link to={`/incidents/${i._id}`} className="font-medium text-slate-800 hover:text-indigo-600">{i.title}</Link>
                      <div className="text-xs text-slate-500">{i.service?.name ?? 'Deleted service'}</div>
                    </td>
                    <td className="px-4 py-3"><SeverityBadge severity={i.severity} /></td>
                    <td className="px-4 py-3"><StatusBadge status={i.status} /></td>
                    <td className="px-4 py-3 text-slate-600">{i.assignee?.name ?? <span className="text-slate-400">Unassigned</span>}</td>
                    <td className="px-4 py-3 text-slate-500" title={new Date(i.createdAt).toLocaleString()}>
                      {timeAgo(i.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination {...result.pagination} onChange={setPage} />
        </>
      )}

      {creating && (
        <Modal title="Report an incident" onClose={closeForm}>
          {services.length === 0 ? (
            <p className="text-sm text-slate-600">
              There are no services yet, and every incident must belong to one.{' '}
              {isAdmin ? <Link to="/services" className="text-indigo-600">Create a service first.</Link> : 'Ask an admin to add one.'}
            </p>
          ) : (
            <IncidentForm services={services} users={users} onSubmit={create} onCancel={closeForm} defaultService={params.get('service') ?? ''} />
          )}
        </Modal>
      )}
    </section>
  );
}
