import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { servicesApi, usersApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import ErrorState from '../components/ErrorState';
import ServiceForm from '../components/ServiceForm';

const ENV_STYLE = {
  production: 'bg-red-50 text-red-700',
  staging: 'bg-amber-50 text-amber-700',
  development: 'bg-slate-100 text-slate-600',
};

export default function ServicesPage() {
  const { isAdmin } = useAuth();
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  // null = closed, {} = creating, a service = editing it
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [s, u] = await Promise.all([servicesApi.list(), usersApi.list()]);
      setServices(s);
      setUsers(u);
      setStatus('ready');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const closeForm = useCallback(() => setEditing(null), []);

  const save = async (values) => {
    if (editing?._id) {
      await servicesApi.update(editing._id, values);
      toast.success('Service updated');
    } else {
      await servicesApi.create(values);
      toast.success('Service created');
    }
    setEditing(null);
    load(); // reload so the owner name is populated
  };

  const remove = async (service) => {
    if (!window.confirm(`Delete "${service.name}"? This cannot be undone.`)) return;
    try {
      await servicesApi.remove(service._id);
      setServices((list) => list.filter((s) => s._id !== service._id));
      toast.success('Service deleted');
    } catch (err) {
      toast.error(err.message); // e.g. 409 when incidents still reference the service
    }
  };

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Services</h1>
          <p className="text-sm text-slate-500">The systems your team runs. Every incident belongs to one.</p>
        </div>
        {isAdmin && <Button onClick={() => setEditing({})}>+ New service</Button>}
      </div>

      {status === 'loading' && <Spinner />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}

      {status === 'ready' && services.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No services yet.{' '}
          {isAdmin ? 'Create the first one to start reporting incidents.' : 'Ask an admin to add one.'}
        </div>
      )}

      {status === 'ready' && services.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Environment</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((s) => (
                <tr key={s._id}>
                  <td className="px-4 py-3">
                    <div className="font-medium">{s.name}</div>
                    {s.description && <div className="text-xs text-slate-500">{s.description}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 text-xs ${ENV_STYLE[s.environment]}`}>{s.environment}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.owner?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link to={`/incidents?service=${s._id}`} className="rounded-md px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50">
                        Incidents
                      </Link>
                      {isAdmin && (
                        <>
                          <Button variant="ghost" onClick={() => setEditing(s)}>Edit</Button>
                          <Button variant="ghost" className="text-red-600" onClick={() => remove(s)}>Delete</Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal title={editing._id ? `Edit ${editing.name}` : 'New service'} onClose={closeForm}>
          <ServiceForm service={editing._id ? editing : null} users={users} onSubmit={save} onCancel={closeForm} />
        </Modal>
      )}
    </section>
  );
}
