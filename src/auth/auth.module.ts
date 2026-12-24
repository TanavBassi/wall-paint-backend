import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { rateLimit } from 'express-rate-limit';
import { ActivityModule } from '../activity/activity.module.js';
import type { Env } from '../config/env.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    UsersModule,
    ActivityModule,
    SettingsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: `${config.get('JWT_EXPIRES_IN_DAYS', { infer: true })}d`,
        },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule implements NestModule {
  constructor(private readonly config: ConfigService<Env, true>) {}

  /** Limits login and register attempts per minute from one address, so passwords cannot be guessed quickly. */
  configure(consumer: MiddlewareConsumer) {
    const limiter = rateLimit({
      windowMs: 60_000,
      limit: this.config.get('AUTH_LIMIT_PER_MINUTE', { infer: true }),
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        statusCode: 429,
        message: 'Too many attempts. Please wait a minute and try again.',
      },
    });
    consumer.apply(limiter).forRoutes('auth/login', 'auth/register');
  }
}
