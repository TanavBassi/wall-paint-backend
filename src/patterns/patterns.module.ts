import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Project, ProjectSchema } from '../projects/project.schema.js';
import { Pattern, PatternSchema } from './pattern.schema.js';
import {
  AdminPatternsController,
  PatternsController,
} from './patterns.controller.js';
import { PatternsService } from './patterns.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Pattern.name, schema: PatternSchema },
      { name: Project.name, schema: ProjectSchema },
    ]),
  ],
  controllers: [PatternsController, AdminPatternsController],
  providers: [PatternsService],
  exports: [PatternsService],
})
export class PatternsModule {}
