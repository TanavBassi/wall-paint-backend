import { Transform } from 'class-transformer';
import { IsInt, IsString, Max, MaxLength, Min } from 'class-validator';
import { trim } from '../common/validation.js';

export class SendFeedbackDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  comment: string = '';
}
