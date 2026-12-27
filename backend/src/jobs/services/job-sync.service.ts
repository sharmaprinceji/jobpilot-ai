
import {
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common';

import { JobsRepository } from '../repositories/jobs.repository.js';
import { GreenhouseAdapter } from '../sources/greenhouse.adapter.js';
import { LeverAdapter } from '../sources/lever.adapter.js';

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
        greenhouse: GreenhouseAdapter,
        lever: LeverAdapter,
    ) {
        this.adapters = {
            GREENHOUSE: greenhouse,
            LEVER: lever,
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

        const adapter = this.adapters[source.name.toUpperCase()];

        if (!adapter) {
            throw new NotFoundException(
                `Unsupported job source type: ${source.name}`,
            );
        }

        const config: JobSourceConfig = {
            sourceKey,
            companyName,
            boardToken: sourceKey,
        };

        const jobs = await adapter.fetchJobs(config);

        let inserted = 0;
        let updated = 0;
        let skipped = 0;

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
                    error instanceof Error ? error.stack : String(error),
                );
            }
        }

        await this.repository.updateSourceSyncTime(source.id);

        return {
            source: source.name,
            company: companyName,
            fetched: jobs.length,
            inserted,
            updated,
            skipped,
            syncedAt: new Date(),
        };
    }
}
