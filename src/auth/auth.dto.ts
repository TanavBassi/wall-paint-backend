import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  MaxLength,
  MinLength,
  registerDecorator,
} from 'class-validator';
import { Text } from '../common/validation.js';
import { UserDto } from '../users/user.dto.js';

const LowerCase = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );

/** bcrypt reads only the first 72 bytes, so a longer password would be cut without warning. */
const MaxBytes = (max: number) => (target: object, propertyName: string) =>
  registerDecorator({
    name: 'maxBytes',
    target: target.constructor,
    propertyName,
    options: { message: `${propertyName} is too long` },
    validator: {
      validate: (value: unknown) =>
        typeof value === 'string' && Buffer.byteLength(value) <= max,
    },
  });

export class RegisterDto {
  @Text(80)
  name: string;

  @LowerCase()
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxBytes(72)
  password: string;
}

export class LoginDto {
  @LowerCase()
  @IsString()
  @MaxLength(254)
  email: string;

  @IsString()
  @MaxLength(200)
  password: string;
}

export class SessionDto {
  /** Send this with every request as "Authorization: Bearer <token>". */
  token: string;
  user: UserDto;
}
