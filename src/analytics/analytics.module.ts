import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Activity, ActivitySchema } from '../activity/activity.schema.js';
import { Feedback, FeedbackSchema } from '../feedback/feedback.schema.js';
import { Photo, PhotoSchema } from '../photos/photo.schema.js';
import { Project, ProjectSchema } from '../projects/project.schema.js';
import {
  VisitSession,
  VisitSessionSchema,
} from '../sessions/session.schema.js';
import { User, UserSchema } from '../users/user.schema.js';
import { AnalyticsController } from './analytics.controller.js';
import { AnalyticsService } from './analytics.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Activity.name, schema: ActivitySchema },
      { name: Photo.name, schema: PhotoSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: VisitSession.name, schema: VisitSessionSchema },
      { name: Feedback.name, schema: FeedbackSchema },
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
