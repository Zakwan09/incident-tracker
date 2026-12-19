require('./setup');
const { describe, test, beforeEach } = require('node:test');
const { expect } = require('expect');
const mongoose = require('mongoose');
const { api, auth, adminAndEngineer, createService, createIncident, setStatus } = require('./helpers');

describe('Incidents', () => {
  let admin;
  let engineer;
  let service;

  beforeEach(async () => {
    ({ admin, engineer } = await adminAndEngineer());
    service = await createService(admin.token);
  });

  test('creating an incident records the reporter and a "created" timeline entry', async () => {
    const incident = await createIncident(engineer.token, { service: service._id, severity: 'P1' });

    expect(incident).toMatchObject({ status: 'open', severity: 'P1', resolvedAt: null });
    expect(incident.reportedBy.name).toBe('Engineer User');
    expect(incident.timeline).toHaveLength(1);
    expect(incident.timeline[0]).toMatchObject({ type: 'created', author: { name: 'Engineer User' } });
  });

  test('unknown service or invalid severity is rejected with 400', async () => {
    const unknown = await api()
      .post('/api/incidents')
      .set(auth(engineer.token))
      .send({ title: 'X', severity: 'P2', service: new mongoose.Types.ObjectId().toString() });
    expect(unknown.status).toBe(400);
    expect(unknown.body.message).toBe('Service does not exist');

    const severity = await api()
      .post('/api/incidents')
      .set(auth(engineer.token))
      .send({ title: 'X', severity: 'P9', service: service._id });
    expect(severity.status).toBe(400);
    expect(severity.body.details.map((d) => d.field)).toContain('severity');
  });

  test('allowed status changes set and clear resolvedAt and add timeline entries', async () => {
    const { _id: id } = await createIncident(engineer.token, { service: service._id });

    const investigating = await setStatus(engineer.token, id, 'investigating', 'Looking at DB pool');
    expect(investigating.status).toBe(200);
    expect(investigating.body.data.resolvedAt).toBeNull();

    const resolved = await setStatus(engineer.token, id, 'resolved');
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.resolvedAt).not.toBeNull();

    const reopened = await setStatus(engineer.token, id, 'open');
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.resolvedAt).toBeNull();

    const messages = reopened.body.data.timeline.map((t) => t.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        'Status changed from open to investigating: Looking at DB pool',
        'Status changed from investigating to resolved',
        'Status changed from resolved to open',
      ])
    );
  });

  test('disallowed or no-op status changes are rejected', async () => {
    const { _id: id } = await createIncident(engineer.token, { service: service._id });

    const same = await setStatus(engineer.token, id, 'open');
    expect(same.status).toBe(400);
    expect(same.body.message).toBe('Incident is already open');

    await setStatus(engineer.token, id, 'resolved');
    const illegal = await setStatus(engineer.token, id, 'investigating');
    expect(illegal.status).toBe(400);
    expect(illegal.body.message).toBe('Cannot move an incident from resolved to investigating');

    const unknown = await setStatus(engineer.token, id, 'closed');
    expect(unknown.status).toBe(400);
  });

  test('status cannot be changed through the general update route', async () => {
    const { _id: id } = await createIncident(engineer.token, { service: service._id });
    const res = await api().patch(`/api/incidents/${id}`).set(auth(engineer.token)).send({ status: 'resolved' });

    expect(res.status).toBe(400);
    expect(res.body.details[0].message).toMatch(/PATCH \/incidents\/:id\/status/);
  });

  test('assigning and changing severity are recorded on the timeline', async () => {
    const { _id: id } = await createIncident(engineer.token, { service: service._id, severity: 'P3' });
    const res = await api()
      .patch(`/api/incidents/${id}`)
      .set(auth(engineer.token))
      .send({ assignee: admin.user._id, severity: 'P1' });

    expect(res.status).toBe(200);
    expect(res.body.data.assignee.name).toBe('Admin User');
    const messages = res.body.data.timeline.map((t) => t.message);
    expect(messages).toEqual(expect.arrayContaining(['Severity changed from P3 to P1', 'Assigned to Admin User']));
  });

  test('comments are added to the timeline; empty comments are rejected', async () => {
    const { _id: id } = await createIncident(engineer.token, { service: service._id });

    const ok = await api().post(`/api/incidents/${id}/comments`).set(auth(admin.token)).send({ message: 'Scaled pool to 50' });
    expect(ok.status).toBe(201);
    expect(ok.body.data).toMatchObject({ type: 'comment', message: 'Scaled pool to 50', author: { name: 'Admin User' } });

    const empty = await api().post(`/api/incidents/${id}/comments`).set(auth(admin.token)).send({ message: '   ' });
    expect(empty.status).toBe(400);
  });

  test('only admins can delete incidents', async () => {
    const { _id: id } = await createIncident(engineer.token, { service: service._id });

    const asEngineer = await api().delete(`/api/incidents/${id}`).set(auth(engineer.token));
    expect(asEngineer.status).toBe(403);

    const asAdmin = await api().delete(`/api/incidents/${id}`).set(auth(admin.token));
    expect(asAdmin.status).toBe(204);

    const gone = await api().get(`/api/incidents/${id}`).set(auth(admin.token));
    expect(gone.status).toBe(404);
  });
});

describe('Incident list filters', () => {
  let admin;
  let engineer;
  let payments;
  let auth0;

  beforeEach(async () => {
    ({ admin, engineer } = await adminAndEngineer());
    payments = await createService(admin.token, 'Payments API');
    auth0 = await createService(admin.token, 'Auth Service');

    await createIncident(engineer.token, { title: 'Checkout timeout', service: payments._id, severity: 'P1', assignee: engineer.user._id });
    await createIncident(engineer.token, { title: 'Login latency', service: auth0._id, severity: 'P3' });
    const fixed = await createIncident(engineer.token, { title: 'Refund webhook failing', service: payments._id, severity: 'P2', assignee: admin.user._id });
    await setStatus(engineer.token, fixed._id, 'resolved');
  });

  const list = (query) => api().get('/api/incidents').query(query).set(auth(engineer.token));
  const titles = (res) => res.body.data.map((i) => i.title).sort();

  test('status=active excludes resolved incidents', async () => {
    const res = await list({ status: 'active' });
    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(['Checkout timeout', 'Login latency']);
  });

  test('filters by severity, service and assignee', async () => {
    expect(titles(await list({ severity: 'P1' }))).toEqual(['Checkout timeout']);
    expect(titles(await list({ service: payments._id }))).toEqual(['Checkout timeout', 'Refund webhook failing']);
    expect(titles(await list({ assignee: 'me' }))).toEqual(['Checkout timeout']);
    expect(titles(await list({ assignee: 'none' }))).toEqual(['Login latency']);
  });

  test('full-text search matches title words', async () => {
    const res = await list({ q: 'webhook' });
    expect(titles(res)).toEqual(['Refund webhook failing']);
  });

  test('pagination returns numbers and the right page size', async () => {
    const res = await list({ page: '2', limit: '2' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 3, pages: 2 });
  });

  test('invalid filter values are rejected with 400', async () => {
    expect((await list({ status: 'done' })).status).toBe(400);
    expect((await list({ limit: '500' })).status).toBe(400);
    expect((await list({ assignee: 'someone' })).status).toBe(400);
  });

  test('list endpoints require authentication', async () => {
    const res = await api().get('/api/incidents');
    expect(res.status).toBe(401);
  });
});
