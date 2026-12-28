
import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AiModule } from '../ai/ai.module.js';
import { StorageModule } from '../infrastructure/storage/storage.module.js';
import { ResumeParserModule } from '../resume-parser/resume-parser.module.js';

import { JobsController } from './jobs.controller.js';
import { JobMatchController } from './job-match.controller.js';
import { JobRecommendationController } from '../job-matching/job-recommendation.controller.js';

import { JobsRepository } from './repositories/jobs.repository.js';
import { CandidateMatchingRepository } from './repositories/candidate-matching.repository.js';

import { GreenhouseAdapter } from './sources/greenhouse.adapter.js';
import { LeverAdapter } from './sources/lever.adapter.js';

import { JobSyncService } from './services/job-sync.service.js';
import { JobsQueryService } from './services/jobs-query.service.js';
import { JobSearchService } from './services/job-search.service.js';
import { JobMatchService } from './services/job-match.service.js';

import { JobMatchingService } from '../job-matching/services/job-matching.service.js';
import { JobRecommendationService } from '../job-matching/services/job-recommendation.service.js';
import { AshbyAdapter } from './sources/ashby.adapter.js';
import { JobSourcesController } from '../job-sources/job-sources.controller.js';
import { JobSourcesRepository } from '../job-sources/repositories/job-sources.repository.js';
import { JobSourcesService } from '../job-sources/services/job-sources.service.js';
import { JobSyncHistoryRepository } from './repositories/job-sync-history.repository.js';
import { QueueModule } from '../infrastructure/queue/queue.module.js';
import { JobSyncProducer } from '../infrastructure/queue/job-sync/job-sync.producer.js';
import { JobSyncProcessor } from '../infrastructure/queue/job-sync/job-sync.processor.js';
import { JobSyncScheduler } from '../infrastructure/queue/job-sync/job-sync.scheduler.js';
import { JobSyncLockService } from '../infrastructure/queue/job-sync/job-sync-lock.service.js';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    AiModule,
    StorageModule,
    ResumeParserModule,
    QueueModule,
  ],
  controllers: [
    // Register the static recommendation route before dynamic job routes.
    JobRecommendationController,
    JobsController,
    JobMatchController,
    JobSourcesController,
  ],
  providers: [
    GreenhouseAdapter,
    AshbyAdapter,
    LeverAdapter,
    JobsRepository,
    CandidateMatchingRepository,
    JobSyncService,
    JobsQueryService,
    JobSearchService,
    JobMatchService,
    JobMatchingService,
    JobRecommendationService,
    JobSourcesRepository,
    JobSourcesService,
    JobSyncHistoryRepository,
    JobSyncProducer,
    JobSyncProcessor,
    JobSyncScheduler,
    JobSyncLockService
  ],
  exports: [
    JobSyncService,
    JobsQueryService,
    JobSearchService,
    JobMatchingService,
    JobRecommendationService,
  ],
})
export class JobsModule { }
