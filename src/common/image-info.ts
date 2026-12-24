import { imageSize } from 'image-size';

const TYPES: Record<string, { mimeType: string; extension: string }> = {
  jpg: { mimeType: 'image/jpeg', extension: 'jpg' },
  png: { mimeType: 'image/png', extension: 'png' },
};

export interface ImageInfo {
  mimeType: string;
  extension: string;
  width: number;
  height: number;
}

/**
 * Reads the type and size from the file's own bytes. The file name and the type the
 * browser sends are easy to fake, so they are never used. Returns null if it is not a JPG or PNG.
 */
export function readImageInfo(buffer: Buffer): ImageInfo | null {
  try {
    const { type, width, height, orientation } = imageSize(buffer);
    const known = TYPES[type ?? ''];
    if (!known || !width || !height) return null;
    // Phones often store a photo sideways with a "turn me" note (EXIF orientation 5 to 8).
    const sideways = (orientation ?? 1) >= 5;
    return {
      ...known,
      width: sideways ? height : width,
      height: sideways ? width : height,
    };
  } catch {
    return null;
  }
}
