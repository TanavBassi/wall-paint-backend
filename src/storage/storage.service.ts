import type { Readable } from 'node:stream';

/**
 * What the app needs from photo storage. The rest of the code only knows this class,
 * so moving from the local disk to Vercel Blob or Amazon S3 means writing one new
 * version of it and choosing it in storage.module.ts.
 */
export abstract class StorageService {
  abstract save(key: string, data: Buffer): Promise<void>;
  abstract open(key: string): Promise<Readable>;
  abstract remove(key: string): Promise<void>;
}
