import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { AdminOnly } from '../common/admin.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { PageQueryDto } from '../common/validation.js';
import type { UserDocument } from '../users/user.schema.js';
import {
  AdminProjectPageDto,
  CreateProjectDto,
  ProjectDto,
  ProjectSummaryDto,
  SaveProjectDto,
} from './project.dto.js';
import { ProjectsService } from './projects.service.js';

@ApiTags('projects')
@ApiBearerAuth()
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  /** Your saved designs, newest first, without the wall outlines. */
  @Get()
  list(@CurrentUser() user: UserDocument): Promise<ProjectSummaryDto[]> {
    return this.projects.list(user._id);
  }

  /** One design with its wall outlines, ready to edit. */
  @Get(':id')
  get(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<ProjectDto> {
    return this.projects.get(user._id, id);
  }

  @Post()
  create(
    @CurrentUser() user: UserDocument,
    @Body() dto: CreateProjectDto,
  ): Promise<ProjectDto> {
    return this.projects.create(user._id, dto);
  }

  @Put(':id')
  update(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: SaveProjectDto,
  ): Promise<ProjectDto> {
    return this.projects.update(user._id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    return this.projects.remove(user._id, id);
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@AdminOnly()
@Controller('admin/projects')
export class AdminProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@Query() { page }: PageQueryDto): Promise<AdminProjectPageDto> {
    return this.projects.pageForAdmin(page);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseObjectIdPipe) id: Types.ObjectId): Promise<void> {
    return this.projects.removeAsAdmin(id);
  }
}
