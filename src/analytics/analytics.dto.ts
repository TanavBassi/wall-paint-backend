import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

const RANGES = [7, 14, 30, 90];

export class AnalyticsQueryDto {
  @ApiPropertyOptional({ enum: RANGES, default: 14 })
  @IsOptional()
  @Type(() => Number)
  @IsIn(RANGES)
  days = 14;

  /** The admin's time zone, for example Asia/Kolkata, so days start at their midnight. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  timeZone: string = 'UTC';
}

export class TotalsDto {
  users: number;
  photosUploaded: number;
  projectsSaved: number;
  visits: number;
  averageVisitSeconds: number;
  feedbackCount: number;
  averageRating: number | null;
}

export class DayDto {
  date: string;
  photosUploaded: number;
  projectsSaved: number;
}

export class TopColorDto {
  hex: string;
  walls: number;
}

export class FeedbackItemDto {
  userName: string | null;
  rating: number;
  comment: string;
  createdAt: Date;
}

export class AnalyticsDto {
  totals: TotalsDto;
  days: DayDto[];
  /** How many people gave 1, 2, 3, 4 and 5, in that order. */
  ratingCounts: number[];
  topColors: TopColorDto[];
  latestFeedback: FeedbackItemDto[];
  updatedAt: Date;
}
