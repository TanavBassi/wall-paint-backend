import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import type { ActivityPageDto } from './activity.dto.js';
import { Activity, type ActivityType } from './activity.schema.js';

const PAGE_SIZE = 30;

@Injectable()
export class ActivityService {
  constructor(
    @InjectModel(Activity.name) private readonly activities: Model<Activity>,
  ) {}

  async log(user: Types.ObjectId, type: ActivityType, detail = '') {
    await this.activities.create({ user, type, detail });
  }

  async page(page: number): Promise<ActivityPageDto> {
    const [items, total] = await Promise.all([
      this.activities
        .find()
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .populate<{
          user: { _id: Types.ObjectId; name: string; email: string } | null;
        }>('user', 'name email'),
      this.activities.countDocuments(),
    ]);
    return {
      items: items.map((a) => ({
        id: a.id as string,
        user: a.user && {
          id: a.user._id.toString(),
          name: a.user.name,
          email: a.user.email,
        },
        type: a.type,
        detail: a.detail,
        createdAt: a.createdAt,
      })),
      total,
      page,
      pageSize: PAGE_SIZE,
    };
  }
}
