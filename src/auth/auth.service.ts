import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { ActivityService } from '../activity/activity.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { UserDto } from '../users/user.dto.js';
import type { UserDocument } from '../users/user.schema.js';
import { UsersService } from '../users/users.service.js';
import type { LoginDto, RegisterDto, SessionDto } from './auth.dto.js';
import { hashPassword } from './password.js';

@Injectable()
export class AuthService {
  // Checked when the email is unknown, so both answers take the same time and
  // nobody can find out which emails have an account.
  private readonly unknownUserHash = hashPassword('nobody has this password');

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly activity: ActivityService,
    private readonly settings: SettingsService,
  ) {}

  async register({ name, email, password }: RegisterDto): Promise<SessionDto> {
    const { registrationOpen } = await this.settings.get();
    if (!registrationOpen)
      throw new ForbiddenException(
        'New registrations are closed at the moment.',
      );
    const user = await this.users.create({
      name,
      email,
      passwordHash: await hashPassword(password),
      lastLoginAt: new Date(),
    });
    await this.activity.log(user._id, 'register');
    return this.session(user);
  }

  async login({ email, password }: LoginDto): Promise<SessionDto> {
    const user = await this.users.findByEmailWithPassword(email);
    const correct = await bcrypt.compare(
      password,
      user?.passwordHash ?? (await this.unknownUserHash),
    );
    if (!user || !correct)
      throw new UnauthorizedException('The email or password is incorrect.');
    if (!user.active)
      throw new ForbiddenException(
        'This account has been blocked by an administrator.',
      );
    user.lastLoginAt = new Date();
    await user.save();
    await this.activity.log(user._id, 'login');
    return this.session(user);
  }

  private async session(user: UserDocument): Promise<SessionDto> {
    return {
      token: await this.jwt.signAsync({ sub: user.id as string }),
      user: UserDto.from(user),
    };
  }
}
