// First drafted with Code0's Test Writer; corrected after review (response shape,
// per-test isolation, token handling). See README "AI development experience".
require('./setup');
const { describe, test } = require('node:test');
const { expect } = require('expect');
const { api, auth, register } = require('./helpers');

describe('Auth', () => {
  test('first registered user becomes admin, the next becomes engineer', async () => {
    const first = await register('Admin User', 'admin@test.dev');
    const second = await register('Engineer User', 'engineer@test.dev');

    expect(first.user.role).toBe('admin');
    expect(second.user.role).toBe('engineer');
    expect(first.token).toEqual(expect.any(String));
  });

  test('never returns the password hash', async () => {
    const { user } = await register('Admin User', 'admin@test.dev');
    expect(user.password).toBeUndefined();
  });

  test('duplicate email returns 409', async () => {
    await register('First', 'dup@test.dev');
    const res = await api().post('/api/auth/register').send({ name: 'Second', email: 'DUP@test.dev', password: 'password456' });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ success: false, message: expect.stringMatching(/already exists/) });
  });

  test('invalid input returns 400 with field details', async () => {
    const res = await api().post('/api/auth/register').send({ name: '', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.details).toEqual(
      expect.arrayContaining([
        { field: 'name', message: 'Name is required' },
        { field: 'email', message: 'A valid email is required' },
        { field: 'password', message: 'Password must be at least 8 characters' },
      ])
    );
  });

  test('login works with the right password and fails with the wrong one', async () => {
    await register('User', 'user@test.dev', 'correct-password');

    const ok = await api().post('/api/auth/login').send({ email: 'user@test.dev', password: 'correct-password' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toEqual(expect.any(String));

    const bad = await api().post('/api/auth/login').send({ email: 'user@test.dev', password: 'wrong-password' });
    expect(bad.status).toBe(401);
    expect(bad.body.message).toBe('Invalid email or password');
  });

  test('unknown email gets the same 401 message as a wrong password', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'nobody@test.dev', password: 'whatever123' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  test('GET /api/auth/me requires a valid token', async () => {
    const { token } = await register('Me', 'me@test.dev');

    const noToken = await api().get('/api/auth/me');
    expect(noToken.status).toBe(401);
    expect(noToken.body.message).toBe('Not authenticated');

    const badToken = await api().get('/api/auth/me').set(auth('not-a-real-token'));
    expect(badToken.status).toBe(401);

    const ok = await api().get('/api/auth/me').set(auth(token));
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.email).toBe('me@test.dev');
  });
});
