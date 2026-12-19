const request = require('supertest');
const app = require('../src/app');

const api = () => request(app);
const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function register(name, email, password = 'password123') {
  const res = await api().post('/api/auth/register').send({ name, email, password });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { user: res.body.data.user, token: res.body.data.token };
}

/** Registers an admin (first user) and an engineer (second user). */
async function adminAndEngineer() {
  const admin = await register('Admin User', 'admin@test.dev');
  const engineer = await register('Engineer User', 'engineer@test.dev');
  return { admin, engineer };
}

async function createService(adminToken, name = 'Payments API') {
  const res = await api().post('/api/services').set(auth(adminToken)).send({ name });
  if (res.status !== 201) throw new Error(`createService failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

async function createIncident(token, body) {
  const res = await api()
    .post('/api/incidents')
    .set(auth(token))
    .send({ title: 'Checkout returns 500', severity: 'P2', ...body });
  if (res.status !== 201) throw new Error(`createIncident failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

const setStatus = (token, id, status, note) =>
  api().patch(`/api/incidents/${id}/status`).set(auth(token)).send({ status, note });

module.exports = { app, api, auth, register, adminAndEngineer, createService, createIncident, setStatus };
