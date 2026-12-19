require('./setup');
const { describe, test, beforeEach } = require('node:test');
const { expect } = require('expect');
const { api, auth, adminAndEngineer, createService, createIncident, setStatus } = require('./helpers');

describe('Dashboard stats', () => {
  let admin;
  let engineer;

  beforeEach(async () => {
    ({ admin, engineer } = await adminAndEngineer());
    const payments = await createService(admin.token, 'Payments API');
    const web = await createService(admin.token, 'Web Frontend');

    await createIncident(engineer.token, { service: payments._id, severity: 'P1', assignee: engineer.user._id });
    const investigating = await createIncident(engineer.token, { service: payments._id, severity: 'P3' });
    await setStatus(engineer.token, investigating._id, 'investigating');
    const resolved = await createIncident(engineer.token, { service: web._id, severity: 'P2' });
    await setStatus(engineer.token, resolved._id, 'resolved');
  });

  const overview = (token, tz) => api().get('/api/stats/overview').query(tz ? { tz } : {}).set(auth(token));

  test('totals and per-severity counts match the data', async () => {
    const res = await overview(engineer.token, 'Asia/Kolkata');
    expect(res.status).toBe(200);
    const { totals, openBySeverity, topServices, mttr, timeZone } = res.body.data;

    expect(timeZone).toBe('Asia/Kolkata');
    expect(totals).toEqual({ open: 2, investigating: 1, resolved: 1, openCritical: 1, unassignedOpen: 1, assignedToMe: 1 });
    expect(openBySeverity).toEqual([
      { severity: 'P1', count: 1 },
      { severity: 'P2', count: 0 },
      { severity: 'P3', count: 1 },
      { severity: 'P4', count: 0 },
    ]);
    expect(topServices).toEqual([expect.objectContaining({ name: 'Payments API', count: 2 })]);
    expect(mttr.resolvedCount).toBe(1);
    expect(mttr.avgMs).toBeGreaterThanOrEqual(0);
  });

  test('"assigned to me" depends on who asks', async () => {
    const res = await overview(admin.token);
    expect(res.body.data.totals.assignedToMe).toBe(0);
  });

  test('trend always has 14 days and its totals match today\'s activity', async () => {
    const { trend } = (await overview(engineer.token)).body.data;
    expect(trend).toHaveLength(14);
    expect(trend.reduce((sum, d) => sum + d.reported, 0)).toBe(3);
    expect(trend.reduce((sum, d) => sum + d.resolved, 0)).toBe(1);
  });

  test('an unknown time zone falls back to UTC instead of failing', async () => {
    const res = await overview(engineer.token, 'Not/AZone');
    expect(res.status).toBe(200);
    expect(res.body.data.timeZone).toBe('UTC');
  });

  test('requires authentication', async () => {
    const res = await api().get('/api/stats/overview');
    expect(res.status).toBe(401);
  });
});
