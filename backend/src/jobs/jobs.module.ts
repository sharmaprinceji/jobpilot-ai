import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';

import { JobsController } from './jobs.controller.js';
import { JobsRepository } from './repositories/jobs.repository.js';
import { JobSyncService } from './services/job-sync.service.js';
import { JobsQueryService } from './services/jobs-query.service.js';
import { JobSearchService } from './services/job-search.service.js';

import { GreenhouseAdapter } from './sources/greenhouse.adapter.js';
import { LeverAdapter } from './sources/lever.adapter.js';

@Module({
  imports: [AuthModule],
  controllers: [JobsController],
  providers: [
    GreenhouseAdapter,
    LeverAdapter,
    JobsRepository,
    JobSyncService,
    JobsQueryService,
    JobSearchService,
  ],
  exports: [
    JobSyncService,
    JobsQueryService,
    JobSearchService,
  ],
})
export class JobsModule {}