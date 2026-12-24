import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminOnly } from '../common/admin.decorator.js';
import { PageQueryDto } from '../common/validation.js';
import { ActivityPageDto } from './activity.dto.js';
import { ActivityService } from './activity.service.js';

@ApiTags('admin')
@ApiBearerAuth()
@AdminOnly()
@Controller('admin/activity')
export class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  /** What users did, newest first. */
  @Get()
  list(@Query() { page }: PageQueryDto): Promise<ActivityPageDto> {
    return this.activity.page(page);
  }
}
