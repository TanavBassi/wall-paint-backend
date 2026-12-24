import { Equals } from 'class-validator';
import { Text } from '../common/validation.js';
import type { PhotoDocument } from './photo.schema.js';

export class UploadPhotoDto {
  @Text(120)
  name: string;

  /** Form fields arrive as text, so this is the word "true". */
  @Equals('true', { message: 'Please confirm that the photo is your own.' })
  ownPhoto: string;
}

export class PhotoDto {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
  projectCount: number;
  createdAt: Date;

  static from(photo: PhotoDocument, projectCount = 0): PhotoDto {
    const { name, mimeType, size, width, height, createdAt } = photo;
    return {
      id: photo.id as string,
      name,
      mimeType,
      size,
      width,
      height,
      projectCount,
      createdAt,
    };
  }
}
