
import { Module } from '@nestjs/common';

import { JobsModule } from '../jobs/jobs.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';

import { JobMatchingService } from './services/job-matching.service.js';
import { JobRecommendationService } from './services/job-recommendation.service.js';
import { CandidateMatchingRepository } from '../jobs/repositories/candidate-matching.repository.js';
import { JobRecommendationController } from './job-recommendation.controller.js';


@Module({
  imports: [
    JobsModule,
    PrismaModule,
  ],
  controllers:[JobRecommendationController],
  providers: [
    JobMatchingService,
    JobRecommendationService,
    CandidateMatchingRepository,
  ],
  exports: [
    JobMatchingService,
    JobRecommendationService,
  ],
})
export class JobMatchingModule {}
