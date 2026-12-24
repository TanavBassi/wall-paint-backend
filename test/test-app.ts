import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Connection, Model } from 'mongoose';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';

export const PASSWORD = 'a good password';

/**
 * Starts the whole API against an empty database that is only for tests.
 * TEST_MONGODB_URI points at a running MongoDB; without it a temporary one is downloaded
 * and started. MONGODB_URI from .env is never used, so real data is safe.
 */
export async function startTestApp(env: Record<string, string> = {}) {
  const memory = process.env.TEST_MONGODB_URI
    ? null
    : await MongoMemoryServer.create();
  const uploadDir = await mkdtemp(join(tmpdir(), 'wall-paint-'));
  process.env.MONGODB_URI = memory
    ? memory.getUri('wall-paint-test')
    : process.env.TEST_MONGODB_URI;
  process.env.JWT_SECRET = 'only-for-tests-only-for-tests-only-for-tests';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';
  process.env.UPLOAD_DIR = uploadDir;
  // Empty, so tests never upload to the real Cloudinary account in .env.
  process.env.CLOUDINARY_URL = '';
  process.env.AUTH_LIMIT_PER_MINUTE = '1000';
  Object.assign(process.env, env);

  // Loaded here, after the settings above, because the module reads them straight away.
  const { AppModule } = await import('../src/app.module.js');
  const { configureApp } = await import('../src/configure-app.js');
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    logger: ['error'],
  });
  configureApp(app);
  await app.init();

  const connection = app.get<Connection>(getConnectionToken());
  if (!connection.name.includes('test'))
    throw new Error('The test database name must contain "test".');
  await connection.dropDatabase();
  await Promise.all(
    Object.values(connection.models).map((m) => m.syncIndexes()),
  );

  const http = () => request(app.getHttpServer());
  const model = <T>(name: string) =>
    app.get<Model<T>>(getModelToken(name), { strict: false });

  return {
    http,
    model,
    uploadDir,
    /** Registers a user and returns the header that logs them in. */
    async signUp(email: string, role: 'user' | 'admin' = 'user') {
      const res = await http()
        .post('/api/auth/register')
        .send({ name: 'Test Person', email, password: PASSWORD })
        .expect(201);
      const { token, user } = res.body as {
        token: string;
        user: { id: string };
      };
      if (role === 'admin')
        await model('User').updateOne({ _id: user.id }, { role });
      return { id: user.id, auth: { Authorization: `Bearer ${token}` } };
    },
    async stop() {
      await app.close();
      await memory?.stop();
      await rm(uploadDir, { recursive: true, force: true });
    },
  };
}

export type TestApp = Awaited<ReturnType<typeof startTestApp>>;

/** A real 1 x 1 PNG picture. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

export const paint = {
  type: 'solid',
  color1: '#23503f',
  color2: '#ffffff',
  shape: 'stripes',
  finish: 'matte',
  opacity: 0.9,
  brightness: 1,
  scale: 1,
  angle: 0,
  split: 0.5,
};

export const design = {
  name: 'Green wall',
  walls: [
    {
      name: 'Back wall',
      steps: [
        {
          kind: 'polygon',
          mode: 'add',
          points: [0.1, 0.1, 0.9, 0.1, 0.9, 0.8],
        },
        {
          kind: 'brush',
          mode: 'erase',
          size: 0.05,
          points: [0.5, 0.5, 0.6, 0.6],
        },
      ],
      paint,
    },
  ],
  thumbnail: 'data:image/jpeg;base64,/9j/4AAQ',
};
