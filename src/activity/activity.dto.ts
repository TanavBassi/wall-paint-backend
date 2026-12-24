import { ApiProperty } from '@nestjs/swagger';
import { ACTIVITY_TYPES, type ActivityType } from './activity.schema.js';

export class PersonDto {
  id: string;
  name: string;
  email: string;
}

export class ActivityDto {
  id: string;
  user: PersonDto | null;
  @ApiProperty({ enum: ACTIVITY_TYPES })
  type: ActivityType;
  detail: string;
  createdAt: Date;
}

export class ActivityPageDto {
  items: ActivityDto[];
  total: number;
  page: number;
  pageSize: number;
}
