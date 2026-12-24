import { Body, Controller, Delete, Param, Patch, Put } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { ColorsService } from '../colors/colors.service.js';
import { AdminOnly } from '../common/admin.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { PatternsService } from '../patterns/patterns.service.js';
import { UpdateUserDto, UserDto } from './user.dto.js';
import type { UserDocument } from './user.schema.js';
import { UsersService } from './users.service.js';

@ApiTags('favourites')
@ApiBearerAuth()
@Controller('me/favorites')
export class FavoritesController {
  constructor(
    private readonly users: UsersService,
    private readonly colors: ColorsService,
    private readonly patterns: PatternsService,
  ) {}

  @Put('colors/:id')
  async addColor(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<UserDto> {
    await this.colors.getVisible(id);
    return this.users.setFavorite(user, 'favoriteColors', id, true);
  }

  @Delete('colors/:id')
  removeColor(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<UserDto> {
    return this.users.setFavorite(user, 'favoriteColors', id, false);
  }

  @Put('patterns/:id')
  async addPattern(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<UserDto> {
    await this.patterns.getVisible(id);
    return this.users.setFavorite(user, 'favoritePatterns', id, true);
  }

  @Delete('patterns/:id')
  removePattern(
    @CurrentUser() user: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<UserDto> {
    return this.users.setFavorite(user, 'favoritePatterns', id, false);
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@AdminOnly()
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: UsersService) {}

  /** Change a user's role, or block and unblock the account. */
  @Patch(':id')
  update(
    @CurrentUser() admin: UserDocument,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: UpdateUserDto,
  ): Promise<UserDto> {
    return this.users.update(admin, id, dto);
  }
}
