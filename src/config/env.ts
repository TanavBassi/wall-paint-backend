import { plainToInstance, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

/** Every setting the server reads from .env. A missing or wrong one stops the start with a clear message. */
export class Env {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(65535)
  PORT = 3000;

  @Matches(/^mongodb(\+srv)?:\/\//, {
    message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://',
  })
  MONGODB_URI: string;

  @IsString()
  @MinLength(32, {
    message:
      'JWT_SECRET must be at least 32 characters. Run "npm run setup" to create one.',
  })
  JWT_SECRET: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(90)
  JWT_EXPIRES_IN_DAYS = 7;

  @IsString()
  CLIENT_ORIGIN = 'http://localhost:5173';

  @IsNotEmpty()
  UPLOAD_DIR = 'uploads';

  @Type(() => Number)
  @IsInt()
  @Min(0)
  TRUST_PROXY = 0;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  AUTH_LIMIT_PER_MINUTE = 10;
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, { exposeDefaultValues: true });
  const errors = validateSync(env);
  if (errors.length) {
    const lines = errors.flatMap((e) => Object.values(e.constraints ?? {}));
    throw new Error(`Please fix your .env file:\n- ${lines.join('\n- ')}`);
  }
  return env;
}
