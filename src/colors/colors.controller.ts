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
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { AdminOnly } from '../common/admin.decorator.js';
import { Public } from '../common/public.decorator.js';
import { ColorDto, SaveColorDto } from './color.dto.js';
import { ColorsService } from './colors.service.js';

@ApiTags('colours')
@Controller('colors')
export class ColorsController {
  constructor(private readonly colors: ColorsService) {}

  /**
   * The colours users can pick. "no-cache" lets the browser keep the list but ask first
   * whether it changed; if not, the answer is an empty 304 instead of the whole list.
   */
  @Public()
  @Get()
  @Header('Cache-Control', 'no-cache')
  list(): Promise<ColorDto[]> {
    return this.colors.list({ active: true });
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@AdminOnly()
@Controller('admin/colors')
export class AdminColorsController {
  constructor(private readonly colors: ColorsService) {}

  /** All colours, including hidden ones. */
  @Get()
  list(): Promise<ColorDto[]> {
    return this.colors.list();
  }

  @Post()
  create(@Body() dto: SaveColorDto): Promise<ColorDto> {
    return this.colors.create(dto);
  }

  @Put(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: SaveColorDto,
  ): Promise<ColorDto> {
    return this.colors.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseObjectIdPipe) id: Types.ObjectId): Promise<void> {
    return this.colors.remove(id);
  }
}
