import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminOnly } from '../common/admin.decorator.js';
import { AdminUserDto } from '../users/user.dto.js';
import { AnalyticsDto, AnalyticsQueryDto } from './analytics.dto.js';
import { AnalyticsService } from './analytics.service.js';

@ApiTags('admin')
@ApiBearerAuth()
@AdminOnly()
@Controller('admin')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  /** The four KPIs from the brief, plus daily numbers for the charts. */
  @Get('analytics')
  overview(@Query() query: AnalyticsQueryDto): Promise<AnalyticsDto> {
    return this.analytics.overview(query);
  }

  /** All users with their photo, design and time counts. */
  @Get('users')
  users(): Promise<AdminUserDto[]> {
    return this.analytics.usersWithUsage();
  }
}
