import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { CloudinaryStorageService } from './cloudinary-storage.service.js';
import { LocalStorageService } from './local-storage.service.js';
import { StorageService } from './storage.service.js';

@Global()
@Module({
  providers: [
    {
      provide: StorageService,
      inject: [ConfigService],
      // With a Cloudinary address in .env photos go there, otherwise to a folder on this computer.
      useFactory: (config: ConfigService<Env, true>): StorageService => {
        const url = config.get('CLOUDINARY_URL', { infer: true });
        Logger.log(
          url
            ? 'Photos are kept in Cloudinary'
            : 'Photos are kept on this computer',
          'Storage',
        );
        return url
          ? new CloudinaryStorageService(url)
          : new LocalStorageService(config);
      },
    },
  ],
  exports: [StorageService],
})
export class StorageModule {}
