import {
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { ActivityService } from '../activity/activity.service.js';
import { readImageInfo } from '../common/image-info.js';
import { Project } from '../projects/project.schema.js';
import { SettingsService } from '../settings/settings.service.js';
import { StorageService } from '../storage/storage.service.js';
import { PhotoDto } from './photo.dto.js';
import { Photo, type PhotoDocument } from './photo.schema.js';

@Injectable()
export class PhotosService {
  constructor(
    @InjectModel(Photo.name) private readonly photos: Model<Photo>,
    @InjectModel(Project.name) private readonly projects: Model<Project>,
    private readonly storage: StorageService,
    private readonly settings: SettingsService,
    private readonly activity: ActivityService,
  ) {}

  async list(owner: Types.ObjectId): Promise<PhotoDto[]> {
    const [photos, counts] = await Promise.all([
      this.photos.find({ owner }).sort({ createdAt: -1 }),
      this.projects.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { owner } },
        { $group: { _id: '$photo', count: { $sum: 1 } } },
      ]),
    ]);
    const countOf = new Map(counts.map((c) => [c._id.toString(), c.count]));
    return photos.map((p) => PhotoDto.from(p, countOf.get(p.id as string)));
  }

  async upload(
    owner: Types.ObjectId,
    name: string,
    file: Buffer,
  ): Promise<PhotoDto> {
    const { maxUploadMb } = await this.settings.get();
    if (file.length > maxUploadMb * 1024 * 1024) {
      throw new PayloadTooLargeException(
        `Photos can be up to ${maxUploadMb} MB.`,
      );
    }
    const info = readImageInfo(file);
    if (!info)
      throw new UnsupportedMediaTypeException(
        'Only JPG and PNG photos are supported.',
      );

    const storageKey = `photos/${owner.toString()}/${randomUUID()}.${info.extension}`;
    await this.storage.save(storageKey, file);
    let photo: PhotoDocument;
    try {
      const { mimeType, width, height } = info;
      photo = await this.photos.create({
        owner,
        name,
        storageKey,
        mimeType,
        width,
        height,
        size: file.length,
      });
    } catch (error) {
      // Without its database entry the file could never be found again.
      await this.storage.remove(storageKey);
      throw error;
    }
    await this.activity.log(owner, 'photo_uploaded', name);
    return PhotoDto.from(photo);
  }

  async openFile(owner: Types.ObjectId, id: Types.ObjectId) {
    const { storageKey, mimeType, size } = await this.own(owner, id);
    return { stream: await this.storage.open(storageKey), mimeType, size };
  }

  /** Deleting a photo also deletes the designs made on it, because they cannot be shown without it. */
  async remove(owner: Types.ObjectId, id: Types.ObjectId): Promise<void> {
    const photo = await this.own(owner, id);
    await this.projects.deleteMany({ photo: photo._id });
    await photo.deleteOne();
    await this.storage.remove(photo.storageKey);
    await this.activity.log(owner, 'photo_deleted', photo.name);
  }

  /** Finds a photo only if it belongs to this user. */
  async own(owner: Types.ObjectId, id: Types.ObjectId): Promise<PhotoDocument> {
    const photo = await this.photos.findOne({ _id: id, owner });
    if (!photo) throw new NotFoundException('Photo not found.');
    return photo;
  }
}
