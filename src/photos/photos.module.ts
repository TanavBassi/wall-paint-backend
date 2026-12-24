import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityModule } from '../activity/activity.module.js';
import { Project, ProjectSchema } from '../projects/project.schema.js';
import { SettingsModule } from '../settings/settings.module.js';
import { Photo, PhotoSchema } from './photo.schema.js';
import { PhotosController } from './photos.controller.js';
import { PhotosService } from './photos.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Photo.name, schema: PhotoSchema },
      { name: Project.name, schema: ProjectSchema },
    ]),
    SettingsModule,
    ActivityModule,
  ],
  controllers: [PhotosController],
  providers: [PhotosService],
  exports: [PhotosService],
})
export class PhotosModule {}
