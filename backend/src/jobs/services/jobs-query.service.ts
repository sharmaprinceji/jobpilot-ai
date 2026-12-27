
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { JobsRepository } from '../repositories/jobs.repository.js';

@Injectable()
export class JobsQueryService {
  constructor(
    private readonly repository: JobsRepository,
  ) {}

  async findAll(page = 1, limit = 20) {
    const jobs = await this.repository.findJobs(page, limit);

    return {
      data: jobs,
      pagination: {
        page,
        limit,
        returned: jobs.length,
        hasMore: jobs.length === limit,
      },
    };
  }

  async findOne(id: string) {
    const job = await this.repository.findJobById(id);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return {
      data: job,
    };
  }
}
