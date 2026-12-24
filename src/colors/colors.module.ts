import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Color, ColorSchema } from './color.schema.js';
import {
  AdminColorsController,
  ColorsController,
} from './colors.controller.js';
import { ColorsService } from './colors.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Color.name, schema: ColorSchema }]),
  ],
  controllers: [ColorsController, AdminColorsController],
  providers: [ColorsService],
  exports: [ColorsService],
})
export class ColorsModule {}
