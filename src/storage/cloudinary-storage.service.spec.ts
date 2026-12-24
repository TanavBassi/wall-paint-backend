import { jest } from '@jest/globals';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { buffer } from 'node:stream/consumers';
// The Cloudinary package picks http or https while it loads, so this comes before loading it.
process.env.CLOUDINARY_URL =
  'cloudinary://1:x@demo-cloud?upload_prefix=http://127.0.0.1';
const { v2: cloudinary } = await import('cloudinary');
const { CloudinaryStorageService } =
  await import('./cloudinary-storage.service.js');

// A made-up account. A small server on this computer plays the part of Cloudinary.
const storage = new CloudinaryStorageService(
  'cloudinary://123:not-a-real-secret@demo-cloud',
);
const KEY = 'photos/owner/picture.jpg';

describe('CloudinaryStorageService', () => {
  let server: Server;
  let status: number;
  let requests: { url: string; body: string }[];

  beforeAll(async () => {
    server = createServer((req, res) => {
      void buffer(req).then((body) => {
        requests.push({ url: req.url!, body: body.toString('latin1') });
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify(
            status === 200
              ? { result: 'ok' }
              : { error: { message: 'Invalid Signature' } },
          ),
        );
      });
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    cloudinary.config({
      upload_prefix: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    });
  });
  beforeEach(() => {
    status = 200;
    requests = [];
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => new Promise((resolve) => server.close(resolve)));

  it('uploads files as private and signs the request without sending the secret', async () => {
    await storage.save(KEY, Buffer.from('picture bytes'));
    const [{ url, body }] = requests;
    expect(url).toBe('/v1_1/demo-cloud/image/upload');
    expect(body).toMatch(/name="type"\s+authenticated/);
    expect(body).toMatch(
      /name="public_id"\s+wall-paint\/photos\/owner\/picture\s/,
    );
    expect(body).toMatch(/name="signature"/);
    expect(body).toContain('picture bytes');
    expect(body).not.toContain('not-a-real-secret');
  });

  it('opens files through a signed address', async () => {
    const download = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('picture bytes'));
    expect((await buffer(await storage.open(KEY))).toString()).toBe(
      'picture bytes',
    );
    expect(download.mock.calls[0][0]).toMatch(
      /^https:\/\/res\.cloudinary\.com\/demo-cloud\/image\/authenticated\/s--[\w-]+--\/v1\/wall-paint\/photos\/owner\/picture\.jpg/,
    );
  });

  it('deletes the private file', async () => {
    await storage.remove(KEY);
    expect(requests[0].url).toBe('/v1_1/demo-cloud/image/destroy');
    expect(requests[0].body).toContain('wall-paint/photos/owner/picture');
  });

  it('gives clear errors without Cloudinary details', async () => {
    const download = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 404 }));
    await expect(storage.open(KEY)).rejects.toThrow('File not found.');
    download.mockResolvedValue(new Response(null, { status: 401 }));
    await expect(storage.open(KEY)).rejects.toThrow(
      'The photo storage is not working',
    );
    status = 401;
    await expect(storage.save(KEY, Buffer.from('x'))).rejects.toThrow(
      'The photo storage is not working',
    );
  });
});
