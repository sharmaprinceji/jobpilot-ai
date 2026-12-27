
import { BadRequestException, Injectable } from '@nestjs/common';

import { JobsRepository } from '../repositories/jobs.repository.js';
import { SearchJobsDto } from '../dto/search-jobs.dto.js';

@Injectable()
export class JobSearchService {
  constructor(
    private readonly repository: JobsRepository,
  ) {}

  async search(filters: SearchJobsDto) {
    if (
      filters.minExperience !== undefined &&
      filters.maxExperience !== undefined &&
      filters.minExperience > filters.maxExperience
    ) {
      throw new BadRequestException(
        'minExperience cannot be greater than maxExperience',
      );
    }

    const jobs = await this.repository.searchJobs(filters);

    return {
      data: jobs,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        returned: jobs.length,
        hasMore: jobs.length === filters.limit,
      },
      filters: {
        q: filters.q ?? null,
        location: filters.location ?? null,
        workMode: filters.workMode ?? null,
        employmentType: filters.employmentType ?? null,
        minExperience: filters.minExperience ?? null,
        maxExperience: filters.maxExperience ?? null,
      },
    };
  }
}
