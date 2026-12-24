import { PASSWORD, startTestApp, type TestApp } from './test-app.js';

describe('Login and accounts', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(() => t?.stop());

  it('registers a user and never sends the password back', async () => {
    const res = await t
      .http()
      .post('/api/auth/register')
      .send({ name: ' Asha ', email: 'Asha@Example.com', password: PASSWORD })
      .expect(201);
    expect(res.body.user).toMatchObject({
      name: 'Asha',
      email: 'asha@example.com',
      role: 'user',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('refuses the same email twice', async () => {
    const res = await t
      .http()
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'asha@example.com', password: PASSWORD })
      .expect(409);
    expect(res.body.message).toBe('That email is already in use.');
  });

  it.each([
    ['a short password', { password: 'short' }],
    ['a password over 72 bytes', { password: 'é'.repeat(40) }],
    ['a wrong email', { email: 'not-an-email' }],
    ['an empty name', { name: '   ' }],
    ['making yourself admin', { role: 'admin' }],
  ])('refuses %s', async (_what, change) => {
    await t
      .http()
      .post('/api/auth/register')
      .send({
        name: 'Ben',
        email: 'ben@example.com',
        password: PASSWORD,
        ...change,
      })
      .expect(400);
  });

  it('logs in with the right password only', async () => {
    const good = await t
      .http()
      .post('/api/auth/login')
      .send({ email: 'ASHA@example.com', password: PASSWORD })
      .expect(200);
    await t
      .http()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${good.body.token}`)
      .expect(200);

    const wrong = await t
      .http()
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong' })
      .expect(401);
    const unknown = await t
      .http()
      .post('/api/auth/login')
      .send({ email: 'who@example.com', password: 'wrong' })
      .expect(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('does not accept a database query in place of text', async () => {
    await t
      .http()
      .post('/api/auth/login')
      .send({ email: { $gt: '' }, password: PASSWORD })
      .expect(400);
  });

  it('needs a valid token for private routes', async () => {
    await t.http().get('/api/auth/me').expect(401);
    await t
      .http()
      .get('/api/projects')
      .set('Authorization', 'Bearer nonsense')
      .expect(401);
  });

  it('keeps normal users out of every admin route', async () => {
    const user = await t.signUp('normal@example.com');
    for (const path of [
      'users',
      'activity',
      'projects',
      'analytics',
      'colors',
      'patterns',
    ]) {
      await t.http().get(`/api/admin/${path}`).set(user.auth).expect(403);
      await t.http().get(`/api/admin/${path}`).expect(401);
    }
    await t.http().put('/api/settings').set(user.auth).send({}).expect(403);
  });

  it('lets an admin block a user, which works at once', async () => {
    const admin = await t.signUp('admin@example.com', 'admin');
    const user = await t.signUp('blocked@example.com');
    await t
      .http()
      .patch(`/api/admin/users/${user.id}`)
      .set(admin.auth)
      .send({ active: false })
      .expect(200);
    await t.http().get('/api/auth/me').set(user.auth).expect(401);
    await t
      .http()
      .post('/api/auth/login')
      .send({ email: 'blocked@example.com', password: PASSWORD })
      .expect(403);
    await t
      .http()
      .patch(`/api/admin/users/${admin.id}`)
      .set(admin.auth)
      .send({ role: 'user' })
      .expect(400);
  });

  it('can close registration', async () => {
    const admin = await t.signUp('boss@example.com', 'admin');
    const { body: settings } = await t.http().get('/api/settings').expect(200);
    await t
      .http()
      .put('/api/settings')
      .set(admin.auth)
      .send({ ...settings, registrationOpen: false })
      .expect(200);
    await t
      .http()
      .post('/api/auth/register')
      .send({ name: 'Late', email: 'late@example.com', password: PASSWORD })
      .expect(403);
    await t
      .http()
      .put('/api/settings')
      .set(admin.auth)
      .send(settings)
      .expect(200);
  });
});
