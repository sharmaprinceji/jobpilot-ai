
import { Injectable, Logger } from '@nestjs/common';
import type {
  JobSourceAdapter,
  JobSourceConfig,
  NormalizedJob,
} from '../interfaces/normalized-job.interface.js';

interface LeverJob {
  id: string;
  text: string;

  createdAt?: number;
  hostedUrl?: string;
  applyUrl?: string;

  description?: string;
  descriptionPlain?: string;

  categories?: {
    location?: string;
    commitment?: string;
    team?: string;
    department?: string;
  };
}

@Injectable()
export class LeverAdapter implements JobSourceAdapter {
  readonly sourceType = 'LEVER';

  private readonly logger = new Logger(LeverAdapter.name);

  async fetchJobs(config: JobSourceConfig): Promise<NormalizedJob[]> {
    const url = new URL(
      `https://api.lever.co/v0/postings/${encodeURIComponent(
        config.boardToken,
      )}`,
    );

    url.searchParams.set('mode', 'json');

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(
        `Lever API failed for ${config.sourceKey}: ${response.status} ${response.statusText}`,
      );
    }

    const data = (await response.json()) as LeverJob[];

    if (!Array.isArray(data)) {
      throw new Error(
        `Invalid Lever response for ${config.sourceKey}`,
      );
    }

    const jobs = data
      .filter((job) => job.id && job.text && (job.hostedUrl || job.applyUrl))
      .map((job): NormalizedJob => ({
        externalId: job.id,
        sourceKey: config.sourceKey,

        title: job.text.trim(),
        company: config.companyName,

        location: job.categories?.location?.trim() || null,
        workMode: null,
        employmentType:
          job.categories?.commitment?.trim() || null,

        description:
          job.descriptionPlain?.trim() ||
          job.description?.trim() ||
          '',

        applicationUrl: job.hostedUrl || job.applyUrl!,

        experienceMin: null,
        experienceMax: null,

        salaryMin: null,
        salaryMax: null,
        salaryCurrency: 'INR',

        postedAt: this.parseTimestamp(job.createdAt),
        sourceUpdatedAt: null,
      }));

    this.logger.log(
      `Fetched ${jobs.length} jobs from Lever: ${config.sourceKey}`,
    );

    return jobs;
  }

  private parseTimestamp(value?: number): Date | null {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
  }
}
