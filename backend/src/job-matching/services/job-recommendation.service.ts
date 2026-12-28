
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Logger } from '@nestjs/common';


import { JobMatchingService } from './job-matching.service.js';

import { JobsRepository } from '../../jobs/repositories/jobs.repository.js';

import type {
  CandidateMatchingProfile,
  MatchingJob,
} from '../interfaces/job-matching.interface.js';
import { CandidateMatchingRepository } from '../../jobs/repositories/candidate-matching.repository.js';
import type { JobRecommendationDto } from '../dto/job-recommendation.dto.js';

@Injectable()
export class JobRecommendationService {
  private readonly logger = new Logger(JobRecommendationService.name);
  constructor(
    private readonly candidateRepository: CandidateMatchingRepository,
    private readonly jobsRepository: JobsRepository,
    private readonly matchingService: JobMatchingService,
  ) { }

  async getRecommendations(
    userId: string,
    filters: JobRecommendationDto,
  ) {
    const { profile, preferences } =
      await this.candidateRepository.findCandidateProfile(userId);

    if (!profile) {
      throw new NotFoundException(
        'Candidate profile not found. Please complete your profile first.',
      );
    }

    if (!preferences) {
      throw new NotFoundException(
        'Job preferences not found. Please configure your preferences first.',
      );
    }

    const candidate: CandidateMatchingProfile = {
      skills: profile.skills ?? [],
      targetRoles: preferences.targetRoles ?? [],
      preferredCities: preferences.preferredCities ?? [],
      preferredWorkModes: preferences.preferredWorkModes ?? [],
      minExperience: preferences.minExperience,
      maxExperience: preferences.maxExperience,
    };

    const jobs = await this.jobsRepository.findActiveJobsForMatching();

    const matchingJobs: MatchingJob[] = jobs.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      workMode: job.workMode,
      description: job.description,
      experienceMin: job.experienceMin,
      experienceMax: job.experienceMax,
    }));

    // Step 1: Check role and experience eligibility
    const eligibleJobs = matchingJobs.filter((job) =>
      this.matchingService.isEligible(candidate, job),
    );

    // Step 2: Rank eligible jobs
    const allRankedJobs = this.matchingService.rankJobs(
      candidate,
      eligibleJobs,
    );

    // Step 3: Apply minimum score
    const minScore = filters.minScore ?? 40;

    const rankedJobs = allRankedJobs.filter(
      (job) => job.matchScore >= minScore,
    );

    // Diagnostic information
    // this.logger.log(`Total active jobs: ${matchingJobs.length}`);
    // this.logger.log(`Eligible jobs: ${eligibleJobs.length}`);
    // this.logger.log(`Ranked jobs: ${allRankedJobs.length}`);
    // this.logger.log(`Minimum score: ${minScore}`);
    // this.logger.log(`Recommended jobs: ${rankedJobs.length}`);

    // this.logger.debug(
    //   JSON.stringify(
    //     allRankedJobs.slice(0, 10).map((job) => ({
    //       title: job.title,
    //       company: job.company,
    //       score: job.matchScore,
    //       level: job.matchLevel,
    //       breakdown: job.breakdown,
    //     })),
    //     null,
    //     2,
    //   ),
    // );



    // const rankedJobs = this.matchingService
    //   .rankJobs(candidate, eligibleJobs)
    //   .filter((job) => job.matchScore >= filters.minScore);

    const total = rankedJobs.length;
    const offset = (filters.page - 1) * filters.limit;

    const recommendations = rankedJobs.slice(
      offset,
      offset + filters.limit,
    );

    return {
      success: true,
      total,
      page: filters.page,
      limit: filters.limit,
      totalPages: Math.ceil(total / filters.limit),
      recommendations,
    };
  }
}
