
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';


import { JobMatchingService } from './job-matching.service.js';

import { JobsRepository } from '../../jobs/repositories/jobs.repository.js';

import type {
  CandidateMatchingProfile,
  MatchingJob,
} from '../interfaces/job-matching.interface.js';
import { CandidateMatchingRepository } from '../../jobs/repositories/candidate-matching.repository.js';

@Injectable()
export class JobRecommendationService {
  constructor(
    private readonly candidateRepository: CandidateMatchingRepository,
    private readonly jobsRepository: JobsRepository,
    private readonly matchingService: JobMatchingService,
  ) {}

  async getRecommendations(userId: string) {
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

    const rankedJobs = this.matchingService.rankJobs(
      candidate,
      matchingJobs,
    );

    return {
      total: rankedJobs.length,
      recommendations: rankedJobs,
    };
  }
}
