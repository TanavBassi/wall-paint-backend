import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  StreamableFile,
  UploadedFile,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { CurrentUser } from '../common/current-user.decorator.js';
import { FileUpload, requireFile } from '../common/upload.js';
import type { UserDocument } from '../users/user.schema.js';
import { PhotoDto, UploadPhotoDto } from './photo.dto.js';
import { PhotosService } from './photos.service.js';

@ApiTags('photos')
@ApiBearerAuth()
@Controller('photos')
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  /** Your room photos, newest first. */
  @Get()
  list(@CurrentUser() user: UserDocument): Promise<PhotoDto[]> {
    return this.photos.list(user._id);
  }

  @Post()
  @FileUpload({
    name: { type: 'string' },
    ownPhoto: { type: 'string', example: 'true' },
  })
  upload(
    @CurrentUser() user: UserDocument,
    @Body() dto: UploadPhotoDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<PhotoDto> {
    return this.photos.upload(user._id, dto.name, requireFile(file));
  }

  /** The picture itself. */
  @Get(':id/file')
  async file(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<StreamableFile> {
    const { stream, mimeType, size } = await this.photos.openFile(user._id, id);
    return new StreamableFile(stream, { type: mimeType, length: size });
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    return this.photos.remove(user._id, id);
  }
}
