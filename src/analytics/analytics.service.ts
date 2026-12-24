import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { Activity, type ActivityType } from '../activity/activity.schema.js';
import { Feedback } from '../feedback/feedback.schema.js';
import { Photo } from '../photos/photo.schema.js';
import { Project } from '../projects/project.schema.js';
import { VisitSession } from '../sessions/session.schema.js';
import { type AdminUserDto, UserDto } from '../users/user.dto.js';
import { User } from '../users/user.schema.js';
import type { AnalyticsDto, AnalyticsQueryDto } from './analytics.dto.js';
import { lastDays, safeTimeZone } from './calendar.js';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Activity.name) private readonly activities: Model<Activity>,
    @InjectModel(Photo.name) private readonly photos: Model<Photo>,
    @InjectModel(Project.name) private readonly projects: Model<Project>,
    @InjectModel(VisitSession.name)
    private readonly visits: Model<VisitSession>,
    @InjectModel(Feedback.name) private readonly feedback: Model<Feedback>,
  ) {}

  async overview(query: AnalyticsQueryDto): Promise<AnalyticsDto> {
    const now = new Date();
    const timeZone = safeTimeZone(query.timeZone);
    const dates = lastDays(query.days, timeZone, now);

    const [
      users,
      photosUploaded,
      projectsSaved,
      daily,
      [visits],
      ratings,
      topColors,
      latest,
    ] = await Promise.all([
      this.users.countDocuments(),
      this.countActivity('photo_uploaded'),
      this.countActivity('project_saved'),
      this.countPerDay(
        new Date(now.getTime() - (query.days + 1) * 86_400_000),
        timeZone,
      ),
      this.visits.aggregate<{ count: number; average: number }>([
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            average: { $avg: '$activeSeconds' },
          },
        },
      ]),
      this.feedback.aggregate<{ _id: number; count: number }>([
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
      this.projects.aggregate<{ _id: string; count: number }>([
        { $unwind: '$walls' },
        { $group: { _id: '$walls.paint.color1', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 6 },
      ]),
      this.feedback
        .find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate<{ user: { name: string } | null }>('user', 'name'),
    ]);

    const ratingCounts = [1, 2, 3, 4, 5].map(
      (r) => ratings.find((x) => x._id === r)?.count ?? 0,
    );
    const feedbackCount = ratingCounts.reduce((sum, n) => sum + n, 0);
    const ratingSum = ratingCounts.reduce((sum, n, i) => sum + n * (i + 1), 0);
    const onDay = (date: string, type: ActivityType) =>
      daily.get(`${date} ${type}`) ?? 0;

    return {
      totals: {
        users,
        photosUploaded,
        projectsSaved,
        visits: visits?.count ?? 0,
        averageVisitSeconds: Math.round(visits?.average ?? 0),
        feedbackCount,
        averageRating: feedbackCount ? ratingSum / feedbackCount : null,
      },
      days: dates.map((date) => ({
        date,
        photosUploaded: onDay(date, 'photo_uploaded'),
        projectsSaved: onDay(date, 'project_saved'),
      })),
      ratingCounts,
      topColors: topColors.map((c) => ({ hex: c._id, walls: c.count })),
      latestFeedback: latest.map((f) => ({
        userName: f.user?.name ?? null,
        rating: f.rating,
        comment: f.comment,
        createdAt: f.createdAt,
      })),
      updatedAt: now,
    };
  }

  /** Every user with how much they use the app. */
  async usersWithUsage(): Promise<AdminUserDto[]> {
    type Row = { _id: Types.ObjectId; value: number };
    const [users, photos, projects, seconds] = await Promise.all([
      this.users.find().sort({ createdAt: -1 }),
      this.photos.aggregate<Row>([
        { $group: { _id: '$owner', value: { $sum: 1 } } },
      ]),
      this.projects.aggregate<Row>([
        { $group: { _id: '$owner', value: { $sum: 1 } } },
      ]),
      this.visits.aggregate<Row>([
        { $group: { _id: '$user', value: { $sum: '$activeSeconds' } } },
      ]),
    ]);
    const byUser = (rows: Row[]) =>
      new Map(rows.map((r) => [r._id.toString(), r.value]));
    const [photoCounts, projectCounts, activeSeconds] = [
      photos,
      projects,
      seconds,
    ].map(byUser);
    return users.map((user) => {
      const dto = UserDto.from(user);
      return {
        ...dto,
        photoCount: photoCounts.get(dto.id) ?? 0,
        projectCount: projectCounts.get(dto.id) ?? 0,
        activeSeconds: Math.round(activeSeconds.get(dto.id) ?? 0),
      };
    });
  }

  private countActivity(type: ActivityType) {
    return this.activities.countDocuments({ type });
  }

  private async countPerDay(
    since: Date,
    timezone: string,
  ): Promise<Map<string, number>> {
    const rows = await this.activities.aggregate<{
      _id: { day: string; type: ActivityType };
      count: number;
    }>([
      {
        $match: {
          type: { $in: ['photo_uploaded', 'project_saved'] },
          createdAt: { $gte: since },
        },
      },
      {
        $group: {
          _id: {
            day: {
              $dateToString: {
                date: '$createdAt',
                format: '%Y-%m-%d',
                timezone,
              },
            },
            type: '$type',
          },
          count: { $sum: 1 },
        },
      },
    ]);
    return new Map(rows.map((r) => [`${r._id.day} ${r._id.type}`, r.count]));
  }
}
