import { startTestApp, type TestApp } from './test-app.js';

describe('Login attempts', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await startTestApp({ AUTH_LIMIT_PER_MINUTE: '3' });
  });
  afterAll(() => t?.stop());

  it('are limited per minute', async () => {
    const attempt = () =>
      t
        .http()
        .post('/api/auth/login')
        .send({ email: 'a@example.com', password: 'guess' });
    for (let i = 0; i < 3; i++) await attempt().expect(401);
    await attempt().expect(429);
  });
});
