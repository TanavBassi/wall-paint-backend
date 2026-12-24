import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ColorsModule } from '../colors/colors.module.js';
import { PatternsModule } from '../patterns/patterns.module.js';
import {
  AdminUsersController,
  FavoritesController,
} from './users.controller.js';
import { User, UserSchema } from './user.schema.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    ColorsModule,
    PatternsModule,
  ],
  controllers: [FavoritesController, AdminUsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
