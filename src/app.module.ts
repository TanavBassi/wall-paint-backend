import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityModule } from './activity/activity.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ColorsModule } from './colors/colors.module.js';
import { type Env, validateEnv } from './config/env.js';
import { FeedbackModule } from './feedback/feedback.module.js';
import { HealthController } from './health/health.controller.js';
import { PatternsModule } from './patterns/patterns.module.js';
import { PhotosModule } from './photos/photos.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { StorageModule } from './storage/storage.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        uri: config.get('MONGODB_URI', { infer: true }),
        serverSelectionTimeoutMS: 10_000,
        retryAttempts: 2,
      }),
    }),
    StorageModule,
    AuthModule,
    UsersModule,
    PhotosModule,
    ProjectsModule,
    ColorsModule,
    PatternsModule,
    FeedbackModule,
    SettingsModule,
    ActivityModule,
    SessionsModule,
    AnalyticsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
