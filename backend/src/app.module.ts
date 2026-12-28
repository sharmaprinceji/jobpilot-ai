
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envValidationSchema } from './config/env.validation.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { HealthModule } from './health/health.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { StorageModule } from './infrastructure/storage/storage.module.js';
import { ResumeModule } from './resume/resume.module.js';
import { JobPreferencesModule } from './job-preferences/job-preferences.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { AiModule } from './ai/ai.module.js';
import { RedisModule } from './infrastructure/queue/redis.module.js';
import { QueueModule } from './infrastructure/queue/queue.module.js';
import { ScheduleModule } from '@nestjs/schedule';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validationSchema: envValidationSchema,
    }),
    PrismaModule,
    HealthModule,
    AuthModule,
    ProfileModule,
    StorageModule,
    ResumeModule,
    JobPreferencesModule,
    JobsModule,
    AiModule,
    RedisModule,
    QueueModule,
    ScheduleModule.forRoot(),
  ],
})
export class AppModule { }
