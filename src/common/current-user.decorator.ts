import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UserDocument } from '../users/user.schema.js';

export type AuthedRequest = Request & { user: UserDocument };

/** Gives a route the logged-in user, which AuthGuard has already loaded. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<AuthedRequest>().user,
);
