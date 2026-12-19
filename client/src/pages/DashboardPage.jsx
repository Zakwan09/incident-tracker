import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { statsApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import ErrorState from '../components/ErrorState';
import StatTile from '../components/dashboard/StatTile';
import ChartCard from '../components/dashboard/ChartCard';
import TrendChart from '../components/dashboard/TrendChart';
import HorizontalBars from '../components/dashboard/HorizontalBars';
import ActivityFeed from '../components/dashboard/ActivityFeed';
import { SEVERITY_META } from '../utils/constants';
import { SEVERITY_RAMP } from '../utils/chartColors';
import { formatDay, formatMs } from '../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setStats(await statsApi.overview());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) return <Spinner />;

  const { totals, mttr, openBySeverity, trend, topServices, recentActivity } = stats;
  const hasAnyIncident = totals.open + totals.resolved > 0;
  const firstName = user.name.split(' ')[0];

  if (!hasAnyIncident) {
    return (
      <section>
        <h1 className="text-2xl font-semibold">Welcome, {firstName}</h1>
        <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No incidents yet, so there is nothing to chart.{' '}
          <Link to="/incidents" className="text-indigo-600">Report the first incident</Link>.
        </div>
      </section>
    );
  }

  const severityRows = openBySeverity.map((s) => ({
    label: SEVERITY_META[s.severity].label,
    value: s.count,
    color: SEVERITY_RAMP[s.severity],
    onClick: () => navigate(`/incidents?status=active&severity=${s.severity}`),
  }));

  const serviceRows = topServices.map((s) => ({
    label: s.name,
    value: s.count,
    onClick: () => navigate(`/incidents?status=active&service=${s.serviceId}`),
  }));

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back, {firstName}</h1>
          <p className="text-sm text-slate-500">How your services are doing right now.</p>
        </div>
        <button onClick={load} className="text-sm text-slate-500 hover:text-indigo-600">Refresh</button>
      </div>

      {/* Headline numbers. Each tile opens the matching filtered list. */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        <StatTile label="Active incidents" value={totals.open} hint={`${totals.investigating} being investigated`} to="/incidents?status=active" />
        <StatTile
          label="Active P1 (critical)"
          value={totals.openCritical}
          hint={totals.openCritical > 0 ? 'Needs attention now' : 'None right now'}
          alert={totals.openCritical > 0}
          to="/incidents?status=active&severity=P1"
        />
        <StatTile label="Unassigned" value={totals.unassignedOpen} hint="Active with no owner" to="/incidents?status=active&assignee=none" />
        <StatTile label="Assigned to you" value={totals.assignedToMe} hint="Active" to="/incidents?status=active&assignee=me" />
        <StatTile
          label="Avg time to resolve"
          value={formatMs(mttr.avgMs)}
          hint={`${mttr.resolvedCount} resolved in the last ${mttr.windowDays} days`}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Reported vs resolved"
          subtitle="Incidents per day, last 14 days"
          table={{
            columns: ['Day', 'Reported', 'Resolved'],
            rows: trend.map((d) => [formatDay(d.date), d.reported, d.resolved]),
          }}
        >
          <TrendChart data={trend} />
        </ChartCard>

        <ChartCard
          title="Active incidents by severity"
          subtitle="Click a bar to see those incidents"
          table={{ columns: ['Severity', 'Active'], rows: openBySeverity.map((s) => [SEVERITY_META[s.severity].label, s.count]) }}
        >
          <HorizontalBars rows={severityRows} />
        </ChartCard>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <ChartCard
          title="Busiest services"
          subtitle="Most active incidents"
          table={serviceRows.length ? { columns: ['Service', 'Active'], rows: serviceRows.map((r) => [r.label, r.value]) } : null}
        >
          {serviceRows.length ? (
            <HorizontalBars rows={serviceRows} labelWidth={130} />
          ) : (
            <p className="text-sm text-slate-500">No active incidents. All clear.</p>
          )}
        </ChartCard>

        <ChartCard title="Time to resolve by severity" subtitle="Average over all resolved incidents">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="pb-2 font-medium">Severity</th>
                <th className="pb-2 text-right font-medium">Average</th>
                <th className="pb-2 text-right font-medium">Resolved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {mttr.bySeverity.map((s) => (
                <tr key={s.severity}>
                  <td className="py-2">
                    <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: SEVERITY_RAMP[s.severity] }} />
                    {SEVERITY_META[s.severity].label}
                  </td>
                  <td className="py-2 text-right font-medium">{formatMs(s.avgMs)}</td>
                  <td className="py-2 text-right text-slate-500">{s.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ChartCard>

        <ChartCard title="Recent activity">
          <ActivityFeed items={recentActivity} />
        </ChartCard>
      </div>
    </section>
  );
}
