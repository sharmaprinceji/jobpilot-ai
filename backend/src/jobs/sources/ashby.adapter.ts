
import { Injectable, Logger } from '@nestjs/common';
import type {
  JobSourceAdapter,
  JobSourceConfig,
  NormalizedJob,
} from '../interfaces/normalized-job.interface.js';

interface AshbyJob {
  id?: string;
  title?: string;
  location?: string;
  workplaceType?: string;
  employmentType?: string;
  descriptionPlain?: string;
  descriptionHtml?: string;
  publishedAt?: string;
  isListed?: boolean;
  jobUrl?: string;
  applyUrl?: string;
}

interface AshbyResponse {
  jobs?: AshbyJob[];
}

@Injectable()
export class AshbyAdapter implements JobSourceAdapter {
  readonly sourceType = 'ASHBY';

  private readonly logger = new Logger(AshbyAdapter.name);

  async fetchJobs(config: JobSourceConfig): Promise<NormalizedJob[]> {
    const url = new URL(
      `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(config.boardToken)}`,
    );

    url.searchParams.set('includeCompensation', 'true');

    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(
        `Ashby API failed for ${config.sourceKey}: ${response.status} ${response.statusText}`,
      );
    }

    const data = (await response.json()) as AshbyResponse;

    if (!Array.isArray(data.jobs)) {
      throw new Error(`Invalid Ashby response for ${config.sourceKey}`);
    }

    const jobs = data.jobs
      .filter((job) => job.isListed !== false)
      .filter(
        (job) =>
          Boolean(job.id) &&
          Boolean(job.title?.trim()) &&
          this.isValidUrl(job.applyUrl || job.jobUrl),
      )
      .map((job): NormalizedJob => ({
        externalId: job.id!,
        sourceKey: config.sourceKey,

        title: job.title!.trim(),
        company: config.companyName,

        location: job.location?.trim() || null,
        workMode: this.normalizeWorkMode(job.workplaceType),
        employmentType: this.normalizeEmploymentType(job.employmentType),

        description:
          job.descriptionPlain?.trim() ||
          this.stripHtml(job.descriptionHtml || ''),

        applicationUrl: job.applyUrl || job.jobUrl!,

        experienceMin: null,
        experienceMax: null,

        salaryMin: null,
        salaryMax: null,
        salaryCurrency: null,

        postedAt: this.parseDate(job.publishedAt),
        sourceUpdatedAt: null,
      }));

    this.logger.log(
      `Fetched ${jobs.length} jobs from Ashby: ${config.sourceKey}`,
    );

    return jobs;
  }

  private normalizeWorkMode(value?: string): string | null {
    if (!value) return null;

    const normalized = value.toLowerCase();

    if (normalized === 'remote') return 'REMOTE';
    if (normalized === 'hybrid') return 'HYBRID';
    if (normalized === 'onsite' || normalized === 'on-site') {
      return 'ONSITE';
    }

    return null;
  }

  private normalizeEmploymentType(value?: string): string | null {
    if (!value) return null;

    const normalized = value.toLowerCase();

    const types: Record<string, string> = {
      fulltime: 'FULL_TIME',
      parttime: 'PART_TIME',
      intern: 'INTERNSHIP',
      contract: 'CONTRACT',
      temporary: 'TEMPORARY',
    };

    return types[normalized] ?? value.toUpperCase();
  }

  private stripHtml(value: string): string {
    return value
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private isValidUrl(value?: string): boolean {
    if (!value) return false;

    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }

  private parseDate(value?: string): Date | null {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
  }
}
