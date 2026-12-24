import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ADMIN_ONLY } from '../common/admin.decorator.js';
import type { AuthedRequest } from '../common/current-user.decorator.js';
import { IS_PUBLIC } from '../common/public.decorator.js';
import { UsersService } from '../users/users.service.js';

/** Runs before every route: checks the login token, then the admin role where it is needed. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets))
      return true;

    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    // The user is read on every request, so blocking an account works at once.
    const user = await this.users.findById(
      await this.userIdFrom(req.get('authorization')),
    );
    if (!user?.active)
      throw new UnauthorizedException('This account is not available.');
    req.user = user;

    if (
      this.reflector.getAllAndOverride<boolean>(ADMIN_ONLY, targets) &&
      user.role !== 'admin'
    ) {
      throw new ForbiddenException('Administrators only.');
    }
    return true;
  }

  private async userIdFrom(header = ''): Promise<string> {
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token)
      throw new UnauthorizedException('Please log in.');
    try {
      return (await this.jwt.verifyAsync<{ sub: string }>(token)).sub;
    } catch {
      throw new UnauthorizedException(
        'Your login has expired. Please log in again.',
      );
    }
  }
}
