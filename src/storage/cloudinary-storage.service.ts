import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { type ConfigOptions, v2 as cloudinary } from 'cloudinary';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { StorageService } from './storage.service.js';

/** Everything goes in one Cloudinary folder, so other projects can share the account. */
const FOLDER = 'wall-paint';

/**
 * Keeps files in Cloudinary. The type "authenticated" makes them private: Cloudinary only
 * shows a file when the address is signed with our secret. That address never leaves the
 * server. The server checks who is asking, then passes the picture on.
 */
@Injectable()
export class CloudinaryStorageService extends StorageService {
  private readonly logger = new Logger(CloudinaryStorageService.name);
  private readonly account: ConfigOptions;

  /** `url` looks like cloudinary://<api key>:<api secret>@<cloud name> */
  constructor(url: string) {
    super();
    const { hostname, username, password } = new URL(url);
    this.account = {
      cloud_name: hostname,
      api_key: decodeURIComponent(username),
      api_secret: decodeURIComponent(password),
      secure: true,
    };
  }

  async save(key: string, data: Buffer) {
    await new Promise<void>((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          ...this.account,
          ...this.asset,
          public_id: this.publicId(key),
          overwrite: false,
          timeout: 60_000,
        },
        (error) => (error ? reject(this.failure('upload', error)) : resolve()),
      );
      upload.end(data);
    });
  }

  async open(key: string) {
    const address = cloudinary.url(this.publicId(key), {
      ...this.account,
      ...this.asset,
      sign_url: true,
      format: key.split('.').pop(),
    });
    let res: Response;
    try {
      res = await fetch(address, { signal: AbortSignal.timeout(30_000) });
    } catch (error) {
      throw this.failure('download', error);
    }
    if (res.status === 404) throw new NotFoundException('File not found.');
    if (!res.ok || !res.body)
      throw this.failure('download', { message: `status ${res.status}` });
    return Readable.fromWeb(res.body as ReadableStream);
  }

  async remove(key: string) {
    try {
      // "invalidate" also clears the copies in Cloudinary's delivery network.
      await cloudinary.uploader.destroy(this.publicId(key), {
        ...this.account,
        ...this.asset,
        invalidate: true,
      });
    } catch (error) {
      throw this.failure('delete', error);
    }
  }

  private readonly asset = {
    resource_type: 'image',
    type: 'authenticated',
  } as const;

  /** Cloudinary adds the file ending itself, so it is left out of the name. */
  private publicId(key: string) {
    return `${FOLDER}/${key.replace(/\.\w+$/, '')}`;
  }

  /** The details go to the server log. The user only sees that storage is not working. */
  private failure(action: string, error: unknown) {
    this.logger.error(
      `Cloudinary ${action} failed: ${(error as { message?: string }).message ?? 'unknown error'}`,
    );
    return new BadGatewayException(
      'The photo storage is not working at the moment. Please try again.',
    );
  }
}
