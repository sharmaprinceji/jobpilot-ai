
import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { JobsRepository } from '../repositories/jobs.repository.js';
import { JobSyncHistoryRepository } from '../repositories/job-sync-history.repository.js';

import { GreenhouseAdapter } from '../sources/greenhouse.adapter.js';
import { LeverAdapter } from '../sources/lever.adapter.js';
import { AshbyAdapter } from '../sources/ashby.adapter.js';

import type {
  JobSourceConfig,
  JobSourceAdapter,
} from '../interfaces/normalized-job.interface.js';

@Injectable()
export class JobSyncService {
  private readonly logger = new Logger(JobSyncService.name);

  private readonly adapters: Record<string, JobSourceAdapter>;

  constructor(
    private readonly repository: JobsRepository,
    private readonly historyRepository: JobSyncHistoryRepository,
    greenhouse: GreenhouseAdapter,
    lever: LeverAdapter,
    ashby: AshbyAdapter,
  ) {
    this.adapters = {
      GREENHOUSE: greenhouse,
      LEVER: lever,
      ASHBY: ashby,
    };
  }

  async syncSource(sourceKey: string, companyName: string) {
    const source = await this.repository.findSourceByKey(sourceKey);

    if (!source) {
      throw new NotFoundException(
        `Job source not found: ${sourceKey}`,
      );
    }

    if (!source.isActive) {
      throw new NotFoundException(
        `Job source is inactive: ${sourceKey}`,
      );
    }

    const sourceType = source.name.toUpperCase();
    const adapter = this.adapters[sourceType];

    if (!adapter) {
      throw new NotFoundException(
        `Unsupported job source type: ${source.name}`,
      );
    }

    // Create history before contacting the external API.
    const syncRun = await this.historyRepository.createRun(source.id);

    let fetched = 0;
    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    try {
      const config: JobSourceConfig = {
        sourceKey,
        companyName,
        boardToken: sourceKey,
      };

      const jobs = await adapter.fetchJobs(config);
      fetched = jobs.length;

      for (const job of jobs) {
        if (
          !job.externalId ||
          !job.title ||
          !job.company ||
          !job.applicationUrl ||
          !job.applicationUrl.startsWith('https://')
        ) {
          skipped++;
          continue;
        }

        try {
          const result = await this.repository.upsertJob(
            source.id,
            job,
          );

          if (result.action === 'inserted') {
            inserted++;
          } else {
            updated++;
          }
        } catch (error) {
          skipped++;

          this.logger.error(
            `Failed to sync job ${job.externalId}`,
            error instanceof Error
              ? error.stack
              : String(error),
          );
        }
      }

      await this.repository.updateSourceSyncTime(source.id);

      await this.historyRepository.completeRun(syncRun.id, {
        fetched,
        inserted,
        updated,
        skipped,
      });

      this.logger.log(
        `Sync completed: ${source.name}/${sourceKey}. ` +
        `Fetched=${fetched}, inserted=${inserted}, ` +
        `updated=${updated}, skipped=${skipped}`,
      );

      return {
        syncRunId: syncRun.id,
        source: source.name,
        company: companyName,
        fetched,
        inserted,
        updated,
        skipped,
        status: 'SUCCESS',
        syncedAt: new Date(),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Unknown synchronization error';

      this.logger.error(
        `Sync failed: ${source.name}/${sourceKey}: ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
      );

      try {
        await this.historyRepository.failRun(
          syncRun.id,
          errorMessage,
        );
      } catch (historyError) {
        this.logger.error(
          'Failed to update sync history',
          historyError instanceof Error
            ? historyError.stack
            : String(historyError),
        );
      }

      throw error;
    }
  }
}
