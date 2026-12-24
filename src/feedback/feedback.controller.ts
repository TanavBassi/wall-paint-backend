import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Model } from 'mongoose';
import { ActivityService } from '../activity/activity.service.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import type { UserDocument } from '../users/user.schema.js';
import { SendFeedbackDto } from './feedback.dto.js';
import { Feedback } from './feedback.schema.js';

@ApiTags('feedback')
@ApiBearerAuth()
@Controller('feedback')
export class FeedbackController {
  constructor(
    @InjectModel(Feedback.name) private readonly feedback: Model<Feedback>,
    private readonly activity: ActivityService,
  ) {}

  /** Rate the app from 1 to 5. */
  @Post()
  @HttpCode(204)
  async send(
    @CurrentUser() user: UserDocument,
    @Body() { rating, comment }: SendFeedbackDto,
  ): Promise<void> {
    await this.feedback.create({ user: user._id, rating, comment });
    await this.activity.log(user._id, 'feedback_sent', `${rating} out of 5`);
  }
}
