import {
  applyDecorators,
  BadRequestException,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { HARD_UPLOAD_LIMIT_MB } from '../settings/settings.dto.js';

/** Accepts one file in the form field "file", plus any extra text fields. */
export const FileUpload = (
  extraFields: Record<string, { type: string; example?: string }> = {},
) =>
  applyDecorators(
    UseInterceptors(
      FileInterceptor('file', {
        limits: { fileSize: HARD_UPLOAD_LIMIT_MB * 1024 * 1024, files: 1 },
      }),
    ),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        required: ['file', ...Object.keys(extraFields)],
        properties: {
          file: { type: 'string', format: 'binary' },
          ...extraFields,
        },
      },
    }),
  );

export function requireFile(file: Express.Multer.File | undefined): Buffer {
  if (!file) throw new BadRequestException('Choose a file to upload.');
  return file.buffer;
}
