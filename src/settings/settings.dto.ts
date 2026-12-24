import { IsBoolean, IsInt, Max, Min } from 'class-validator';
import { Text } from '../common/validation.js';

/** The largest upload the server ever accepts. The admin's own limit can only be lower. */
export const HARD_UPLOAD_LIMIT_MB = 15;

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
