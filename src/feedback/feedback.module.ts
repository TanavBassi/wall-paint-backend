import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityModule } from '../activity/activity.module.js';
import { FeedbackController } from './feedback.controller.js';
import { Feedback, FeedbackSchema } from './feedback.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Feedback.name, schema: FeedbackSchema },
    ]),
    ActivityModule,
  ],
  controllers: [FeedbackController],
})
export class FeedbackModule {}
