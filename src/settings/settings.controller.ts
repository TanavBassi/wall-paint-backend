import { Body, Controller, Get, Header, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminOnly } from '../common/admin.decorator.js';
import { Public } from '../common/public.decorator.js';
import { SettingsDto } from './settings.dto.js';
import { SettingsService } from './settings.service.js';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'no-cache')
  get(): Promise<SettingsDto> {
    return this.settings.get();
  }

  @ApiBearerAuth()
  @AdminOnly()
  @Put()
  update(@Body() dto: SettingsDto): Promise<SettingsDto> {
    return this.settings.update(dto);
  }
}
