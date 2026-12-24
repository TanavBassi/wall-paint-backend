import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Put,
  StreamableFile,
  UploadedFile,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { AdminOnly } from '../common/admin.decorator.js';
import { Public } from '../common/public.decorator.js';
import { FileUpload, requireFile } from '../common/upload.js';
import { PatternDto, SavePatternDto } from './pattern.dto.js';
import { PatternsService } from './patterns.service.js';

@ApiTags('patterns')
@Public()
@Controller('patterns')
export class PatternsController {
  constructor(private readonly patterns: PatternsService) {}

  /** The patterns users can pick. */
  @Get()
  @Header('Cache-Control', 'no-cache')
  list(): Promise<PatternDto[]> {
    return this.patterns.listVisible();
  }

  @Get(':id/image')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  @Header('Cross-Origin-Resource-Policy', 'cross-origin')
  async image(
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<StreamableFile> {
    const { stream, mimeType } = await this.patterns.openImage(id);
    return new StreamableFile(stream, { type: mimeType });
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@AdminOnly()
@Controller('admin/patterns')
export class AdminPatternsController {
  constructor(private readonly patterns: PatternsService) {}

  /** All patterns, including hidden ones. */
  @Get()
  list(): Promise<PatternDto[]> {
    return this.patterns.listAll();
  }

  @Post()
  create(@Body() dto: SavePatternDto): Promise<PatternDto> {
    return this.patterns.create(dto);
  }

  @Put(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: SavePatternDto,
  ): Promise<PatternDto> {
    return this.patterns.update(id, dto);
  }

  /** Upload or replace the picture of an "image" pattern. */
  @Put(':id/image')
  @FileUpload()
  setImage(
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<PatternDto> {
    return this.patterns.setImage(id, requireFile(file));
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseObjectIdPipe) id: Types.ObjectId): Promise<void> {
    return this.patterns.remove(id);
  }
}
