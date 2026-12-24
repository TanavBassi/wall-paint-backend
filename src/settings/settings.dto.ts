import { IsBoolean, IsInt, Max, Min } from 'class-validator';
import { Text } from '../common/validation.js';

/** The largest upload the server ever accepts, which is also the limit of Cloudinary's free plan. */
export const HARD_UPLOAD_LIMIT_MB = 10;

export class SettingsDto {
  @IsBoolean()
  registrationOpen: boolean;

  @IsInt()
  @Min(1)
  @Max(HARD_UPLOAD_LIMIT_MB)
  maxUploadMb: number;

  @IsInt()
  @Min(1)
  @Max(100)
  maxProjectsPerPhoto: number;

  @Text(500)
  disclaimer: string;
}
