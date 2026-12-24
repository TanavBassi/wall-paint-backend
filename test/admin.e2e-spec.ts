import { design, paint, PNG, startTestApp, type TestApp } from './test-app.js';

const color = {
  name: 'Ocean Breeze Blue',
  hex: '#3A7CA5',
  brand: 'Test',
  finishes: ['matte', 'glossy'],
  tags: ['Living Room'],
  shades: [],
};
const pattern = {
  name: 'Leaves',
  category: 'Floral',
  shape: 'image',
  color1: '#ffffff',
  color2: '#000000',
};

describe('Catalogue, favourites and admin', () => {
  let t: TestApp;
  let admin: Awaited<ReturnType<TestApp['signUp']>>;
  let user: typeof admin;

  beforeAll(async () => {
    t = await startTestApp();
    admin = await t.signUp('admin@example.com', 'admin');
    user = await t.signUp('user@example.com');
  });
  afterAll(() => t?.stop());

  it('lets an admin add, change, hide and delete a colour', async () => {
    const { body: made } = await t
      .http()
      .post('/api/admin/colors')
      .set(admin.auth)
      .send(color)
      .expect(201);
    expect(made).toMatchObject({ hex: '#3a7ca5', active: true });
    await t
      .http()
      .post('/api/admin/colors')
      .set(admin.auth)
      .send(color)
      .expect(409);
    expect((await t.http().get('/api/colors').expect(200)).body).toHaveLength(
      1,
    );

    const url = `/api/admin/colors/${made.id}`;
    await t
      .http()
      .put(url)
      .set(admin.auth)
      .send({ ...color, active: false })
      .expect(200);
    expect((await t.http().get('/api/colors')).body).toHaveLength(0);
    expect(
      (await t.http().get('/api/admin/colors').set(admin.auth)).body,
    ).toHaveLength(1);
    await t.http().delete(url).set(admin.auth).expect(204);
    await t.http().delete(url).set(admin.auth).expect(404);
  });

  it('answers "not modified" when the colour list did not change', async () => {
    const first = await t.http().get('/api/colors').expect(200);
    expect(first.headers['cache-control']).toBe('no-cache');
    await t
      .http()
      .get('/api/colors')
      .set('If-None-Match', first.headers.etag as string)
      .expect(304);
  });

  it('remembers favourites once each', async () => {
    const { body: made } = await t
      .http()
      .post('/api/admin/colors')
      .set(admin.auth)
      .send(color)
      .expect(201);
    const url = `/api/me/favorites/colors/${made.id}`;
    await t.http().put(url).set(user.auth).expect(200);
    const { body: twice } = await t.http().put(url).set(user.auth).expect(200);
    expect(twice.favoriteColors).toEqual([made.id]);
    const { body: removed } = await t
      .http()
      .delete(url)
      .set(user.auth)
      .expect(200);
    expect(removed.favoriteColors).toEqual([]);
    await t
      .http()
      .put(`/api/me/favorites/colors/${user.id}`)
      .set(user.auth)
      .expect(404);
  });

  it('shows an image pattern once it has a picture, and protects it while in use', async () => {
    const { body: made } = await t
      .http()
      .post('/api/admin/patterns')
      .set(admin.auth)
      .send(pattern)
      .expect(201);
    const url = `/api/admin/patterns/${made.id}`;
    expect((await t.http().get('/api/patterns')).body).toHaveLength(0);

    await t
      .http()
      .put(`${url}/image`)
      .set(user.auth)
      .attach('file', PNG, 'a.png')
      .expect(403);
    const { body: ready } = await t
      .http()
      .put(`${url}/image`)
      .set(admin.auth)
      .attach('file', PNG, 'a.png')
      .expect(200);
    expect((await t.http().get('/api/patterns')).body).toHaveLength(1);
    const image = await t.http().get(ready.imageUrl).expect(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(image.headers['cache-control']).toContain('immutable');

    const { body: photo } = await t
      .http()
      .post('/api/photos')
      .set(user.auth)
      .field('name', 'Room')
      .field('ownPhoto', 'true')
      .attach('file', PNG, 'a.png')
      .expect(201);
    const walls = [
      {
        ...design.walls[0],
        paint: {
          ...paint,
          type: 'pattern',
          shape: 'image',
          patternId: made.id,
        },
      },
    ];
    const { body: project } = await t
      .http()
      .post('/api/projects')
      .set(user.auth)
      .send({ ...design, walls, photoId: photo.id })
      .expect(201);
    await t.http().delete(url).set(admin.auth).expect(409);
    await t
      .http()
      .delete(`/api/admin/projects/${project.id}`)
      .set(admin.auth)
      .expect(204);
    await t.http().delete(url).set(admin.auth).expect(204);
    await t.http().get(ready.imageUrl).expect(404);
  });

  it('counts the KPIs', async () => {
    const { body: photo } = await t
      .http()
      .post('/api/photos')
      .set(user.auth)
      .field('name', 'Room 2')
      .field('ownPhoto', 'true')
      .attach('file', PNG, 'a.png')
      .expect(201);
    await t
      .http()
      .post('/api/projects')
      .set(user.auth)
      .send({ ...design, photoId: photo.id })
      .expect(201);
    await t
      .http()
      .post('/api/feedback')
      .set(user.auth)
      .send({ rating: 5, comment: 'Lovely' })
      .expect(204);
    await t
      .http()
      .post('/api/feedback')
      .set(user.auth)
      .send({ rating: 2 })
      .expect(204);
    await t
      .http()
      .post('/api/feedback')
      .set(user.auth)
      .send({ rating: 6 })
      .expect(400);

    await t.http().post('/api/sessions/heartbeat').set(user.auth).expect(204);
    await t
      .model('VisitSession')
      .updateOne({}, { lastSeenAt: new Date(Date.now() - 60_000) });
    await t.http().post('/api/sessions/heartbeat').set(user.auth).expect(204);

    const { body } = await t
      .http()
      .get('/api/admin/analytics?days=7&timeZone=Asia/Kolkata')
      .set(admin.auth)
      .expect(200);
    expect(body.totals).toMatchObject({
      users: 2,
      photosUploaded: 2,
      projectsSaved: 2,
      visits: 1,
      averageVisitSeconds: 60,
      feedbackCount: 2,
      averageRating: 3.5,
    });
    expect(body.days).toHaveLength(7);
    expect(body.days[6]).toMatchObject({ photosUploaded: 2, projectsSaved: 2 });
    expect(body.ratingCounts).toEqual([0, 1, 0, 0, 1]);
    expect(body.topColors).toEqual([{ hex: '#23503f', walls: 1 }]);
    expect(body.latestFeedback[0]).toMatchObject({
      userName: 'Test Person',
      rating: 2,
    });
    await t
      .http()
      .get('/api/admin/analytics?days=5')
      .set(admin.auth)
      .expect(400);
  });

  it('lists users, activity and saved designs', async () => {
    const { body: users } = await t
      .http()
      .get('/api/admin/users')
      .set(admin.auth)
      .expect(200);
    expect(users.find((u: { id: string }) => u.id === user.id)).toMatchObject({
      photoCount: 2,
      projectCount: 1,
      activeSeconds: 60,
    });

    const { body: activity } = await t
      .http()
      .get('/api/admin/activity')
      .set(admin.auth)
      .expect(200);
    expect(activity.items[0]).toMatchObject({
      type: 'feedback_sent',
      detail: '2 out of 5',
      user: { email: 'user@example.com' },
    });

    const { body: projects } = await t
      .http()
      .get('/api/admin/projects?page=1')
      .set(admin.auth)
      .expect(200);
    expect(projects).toMatchObject({ total: 1, page: 1 });
    expect(projects.items[0].owner.email).toBe('user@example.com');
  });

  it('reports health, describes the API, and answers only our website', async () => {
    await t.http().get('/api/health').expect(200, { status: 'ok' });
    const { body: docs } = await t.http().get('/docs-json').expect(200);
    expect(docs.paths['/api/projects']).toBeDefined();
    const ours = await t
      .http()
      .get('/api/colors')
      .set('Origin', 'http://localhost:5173');
    expect(ours.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    const other = await t
      .http()
      .get('/api/colors')
      .set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
});
