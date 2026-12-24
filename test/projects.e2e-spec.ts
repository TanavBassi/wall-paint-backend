import { readdir } from 'node:fs/promises';
import { design, paint, PNG, startTestApp, type TestApp } from './test-app.js';

describe('Photos and saved designs', () => {
  let t: TestApp;
  let owner: Awaited<ReturnType<TestApp['signUp']>>;
  let stranger: typeof owner;
  let photoId: string;

  const upload = (
    file: Buffer,
    fields: Record<string, string> = {},
    auth = owner.auth,
  ) => {
    const req = t
      .http()
      .post('/api/photos')
      .set(auth)
      .attach('file', file, 'room.png');
    for (const [key, value] of Object.entries({
      name: 'Living room',
      ownPhoto: 'true',
      ...fields,
    }))
      void req.field(key, value);
    return req;
  };
  const storedFiles = async () =>
    (await readdir(t.uploadDir, { recursive: true })).filter((f) =>
      f.endsWith('.png'),
    );

  beforeAll(async () => {
    t = await startTestApp();
    owner = await t.signUp('owner@example.com');
    stranger = await t.signUp('stranger@example.com');
    photoId = (await upload(PNG).expect(201)).body.id;
  });
  afterAll(() => t?.stop());

  it('gives the photo back to its owner only', async () => {
    const res = await t
      .http()
      .get(`/api/photos/${photoId}/file`)
      .set(owner.auth)
      .expect(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['cache-control']).toBe('no-store');
    expect(Buffer.compare(res.body as Buffer, PNG)).toBe(0);

    await t
      .http()
      .get(`/api/photos/${photoId}/file`)
      .set(stranger.auth)
      .expect(404);
    await t.http().get(`/api/photos/${photoId}/file`).expect(401);
    await t
      .http()
      .delete(`/api/photos/${photoId}`)
      .set(stranger.auth)
      .expect(404);
  });

  it('refuses files that are not pictures, and photos without the ownership tick', async () => {
    await upload(Buffer.from('not a picture')).expect(415);
    await upload(PNG, { ownPhoto: 'false' }).expect(400);
    await t
      .http()
      .post('/api/photos')
      .set(owner.auth)
      .send({ name: 'x', ownPhoto: 'true' })
      .expect(400);
    expect(await storedFiles()).toHaveLength(1);
  });

  it('refuses a photo over the size limit', async () => {
    await upload(Buffer.concat([PNG, Buffer.alloc(11 * 1024 * 1024)])).expect(
      413,
    );
    await upload(Buffer.concat([PNG, Buffer.alloc(16 * 1024 * 1024)])).expect(
      413,
    );
  });

  it('saves a design, opens it again unchanged, and updates it', async () => {
    const { body: saved } = await t
      .http()
      .post('/api/projects')
      .set(owner.auth)
      .send({ ...design, photoId })
      .expect(201);
    const { body: opened } = await t
      .http()
      .get(`/api/projects/${saved.id}`)
      .set(owner.auth)
      .expect(200);
    expect(opened).toMatchObject({ ...design, photoId });

    await t
      .http()
      .put(`/api/projects/${saved.id}`)
      .set(owner.auth)
      .send({ ...design, name: 'New name' })
      .expect(200);
    const { body: list } = await t
      .http()
      .get('/api/projects')
      .set(owner.auth)
      .expect(200);
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('New name');
    expect(list[0].walls[0].steps).toBeUndefined();
    const { body: photos } = await t
      .http()
      .get('/api/photos')
      .set(owner.auth)
      .expect(200);
    expect(photos[0].projectCount).toBe(1);
  });

  it('hides designs and photos from other users', async () => {
    const { body: list } = await t
      .http()
      .get('/api/projects')
      .set(owner.auth)
      .expect(200);
    const url = `/api/projects/${list[0].id}`;
    await t.http().get(url).set(stranger.auth).expect(404);
    await t.http().put(url).set(stranger.auth).send(design).expect(404);
    await t.http().delete(url).set(stranger.auth).expect(404);
    await t
      .http()
      .post('/api/projects')
      .set(stranger.auth)
      .send({ ...design, photoId })
      .expect(404);
  });

  it.each([
    ['no walls', { walls: [] }],
    [
      'a polygon with two corners',
      {
        walls: [
          {
            name: 'A',
            paint,
            steps: [{ kind: 'polygon', mode: 'add', points: [0, 0, 1, 1] }],
          },
        ],
      },
    ],
    [
      'a brush without a size',
      {
        walls: [
          {
            name: 'A',
            paint,
            steps: [{ kind: 'brush', mode: 'add', points: [0, 0] }],
          },
        ],
      },
    ],
    ['a wall without paint', { walls: [{ name: 'A', steps: [] }] }],
    [
      'a wrong colour',
      { walls: [{ name: 'A', steps: [], paint: { ...paint, color1: 'red' } }] },
    ],
    [
      'opacity over 1',
      { walls: [{ name: 'A', steps: [], paint: { ...paint, opacity: 2 } }] },
    ],
    [
      'a thumbnail that is not a JPEG',
      { thumbnail: 'data:text/html;base64,AAAA' },
    ],
  ])('refuses %s', async (_what, change) => {
    await t
      .http()
      .post('/api/projects')
      .set(owner.auth)
      .send({ ...design, photoId, ...change })
      .expect(400);
  });

  it('stops at the design limit for one photo', async () => {
    const admin = await t.signUp('admin@example.com', 'admin');
    const { body: settings } = await t.http().get('/api/settings');
    await t
      .http()
      .put('/api/settings')
      .set(admin.auth)
      .send({ ...settings, maxProjectsPerPhoto: 1 })
      .expect(200);
    await t
      .http()
      .post('/api/projects')
      .set(owner.auth)
      .send({ ...design, photoId })
      .expect(409);
  });

  it('deletes the file and the designs together with the photo', async () => {
    await t.http().delete(`/api/photos/${photoId}`).set(owner.auth).expect(204);
    expect((await t.http().get('/api/projects').set(owner.auth)).body).toEqual(
      [],
    );
    expect(await storedFiles()).toEqual([]);
  });

  it('answers 400 for an id that cannot exist', async () => {
    await t.http().get('/api/projects/abc').set(owner.auth).expect(400);
  });
});
