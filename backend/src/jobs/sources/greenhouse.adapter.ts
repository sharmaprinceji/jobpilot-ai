
import { Injectable, Logger } from '@nestjs/common';
import type {
  JobSourceAdapter,
  JobSourceConfig,
  NormalizedJob,
} from '../interfaces/normalized-job.interface.js';

interface GreenhouseJob {
  id: number;
  title: string;
  updated_at?: string;
  absolute_url: string;
  content?: string;
  location?: {
    name?: string;
  };
}

interface GreenhouseResponse {
  jobs: GreenhouseJob[];
}

@Injectable()
export class GreenhouseAdapter implements JobSourceAdapter {
  readonly sourceType = 'GREENHOUSE';

  private readonly logger = new Logger(GreenhouseAdapter.name);

  async fetchJobs(config: JobSourceConfig): Promise<NormalizedJob[]> {
    const url = new URL(
      `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(
        config.boardToken,
      )}/jobs`,
    );

    url.searchParams.set('content', 'true');

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(
        `Greenhouse API failed for ${config.sourceKey}: ${response.status} ${response.statusText}`,
      );
    }

    const data = (await response.json()) as GreenhouseResponse;

    if (!Array.isArray(data.jobs)) {
      throw new Error(
        `Invalid Greenhouse response for ${config.sourceKey}`,
      );
    }

    const jobs = data.jobs
      .filter((job) => job.id && job.title && job.absolute_url)
      .map((job): NormalizedJob => ({
        externalId: String(job.id),
        sourceKey: config.sourceKey,

        title: job.title.trim(),
        company: config.companyName,

        location: job.location?.name?.trim() || null,
        workMode: null,
        employmentType: null,

        description: job.content?.trim() || '',

        applicationUrl: job.absolute_url,

        experienceMin: null,
        experienceMax: null,

        salaryMin: null,
        salaryMax: null,
        salaryCurrency: 'INR',

        postedAt: null,
        sourceUpdatedAt: this.parseDate(job.updated_at),
      }));

    this.logger.log(
      `Fetched ${jobs.length} jobs from Greenhouse: ${config.sourceKey}`,
    );

    return jobs;
  }

  private parseDate(value?: string): Date | null {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
  }
}
