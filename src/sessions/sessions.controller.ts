import { Controller, HttpCode, Post } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Model } from 'mongoose';
import { CurrentUser } from '../common/current-user.decorator.js';
import type { UserDocument } from '../users/user.schema.js';
import { VisitSession } from './session.schema.js';
import { secondsToAdd } from './visit-time.js';

@ApiTags('sessions')
@ApiBearerAuth()
@Controller('sessions')
export class SessionsController {
  constructor(
    @InjectModel(VisitSession.name)
    private readonly visits: Model<VisitSession>,
  ) {}

  /** The website calls this once a minute while its page is visible. It feeds the "average session duration" KPI. */
  @Post('heartbeat')
  @HttpCode(204)
  async heartbeat(@CurrentUser() user: UserDocument): Promise<void> {
    const now = new Date();
    const visit = await this.visits
      .findOne({ user: user._id })
      .sort({ startedAt: -1 });
    const seconds = visit && secondsToAdd(visit.lastSeenAt, now);
    if (!visit || seconds === null) {
      await this.visits.create({
        user: user._id,
        startedAt: now,
        lastSeenAt: now,
      });
      return;
    }
    // Matching the old lastSeenAt stops two open tabs from counting the same minute twice.
    await this.visits.updateOne(
      { _id: visit._id, lastSeenAt: visit.lastSeenAt },
      { $set: { lastSeenAt: now }, $inc: { activeSeconds: seconds } },
    );
  }
}
