require('./setup');
const { describe, test, beforeEach } = require('node:test');
const { expect } = require('expect');
const { api, auth, adminAndEngineer, createService, createIncident } = require('./helpers');

describe('Services', () => {
  let admin;
  let engineer;

  beforeEach(async () => {
    ({ admin, engineer } = await adminAndEngineer());
  });

  test('admin can create, update, list and delete a service', async () => {
    const created = await api()
      .post('/api/services')
      .set(auth(admin.token))
      .send({ name: 'Auth Service', environment: 'staging', owner: engineer.user._id });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ name: 'Auth Service', environment: 'staging' });
    const id = created.body.data._id;

    const updated = await api().patch(`/api/services/${id}`).set(auth(admin.token)).send({ description: 'Login and tokens' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.description).toBe('Login and tokens');

    const list = await api().get('/api/services').set(auth(engineer.token));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].owner.name).toBe('Engineer User');

    const deleted = await api().delete(`/api/services/${id}`).set(auth(admin.token));
    expect(deleted.status).toBe(204);
    const after = await api().get(`/api/services/${id}`).set(auth(admin.token));
    expect(after.status).toBe(404);
  });

  test('engineers can read but not create, update or delete', async () => {
    const service = await createService(admin.token);

    const create = await api().post('/api/services').set(auth(engineer.token)).send({ name: 'Nope' });
    const update = await api().patch(`/api/services/${service._id}`).set(auth(engineer.token)).send({ name: 'Nope' });
    const remove = await api().delete(`/api/services/${service._id}`).set(auth(engineer.token));

    for (const res of [create, update, remove]) {
      expect(res.status).toBe(403);
      expect(res.body.message).toBe('You do not have permission to do this');
    }
  });

  test('duplicate service name returns 409', async () => {
    await createService(admin.token, 'Payments API');
    const res = await api().post('/api/services').set(auth(admin.token)).send({ name: 'Payments API' });
    expect(res.status).toBe(409);
  });

  test('a service with incidents cannot be deleted', async () => {
    const service = await createService(admin.token);
    await createIncident(engineer.token, { service: service._id });

    const res = await api().delete(`/api/services/${service._id}`).set(auth(admin.token));
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/1 incident\(s\) still belong/);
  });

  test('invalid environment and malformed id are rejected with 400', async () => {
    const env = await api().post('/api/services').set(auth(admin.token)).send({ name: 'X', environment: 'mars' });
    expect(env.status).toBe(400);
    expect(env.body.details[0].field).toBe('environment');

    const badId = await api().get('/api/services/not-an-id').set(auth(admin.token));
    expect(badId.status).toBe(400);
  });
});
