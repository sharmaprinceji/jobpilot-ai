
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { Job, Worker } from 'bullmq';

import { RedisService } from '../redis.service.js';
import { JOB_SYNC_JOB, JOB_SYNC_QUEUE } from '../queue.constants.js';

import type { JobSyncQueuePayload } from './job-sync.producer.js';

import { JobSyncService } from '../../../jobs/services/job-sync.service.js';
import { JobSyncLockService } from './job-sync-lock.service.js';

@Injectable()
export class JobSyncProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobSyncProcessor.name);

  private worker!: Worker<JobSyncQueuePayload>;

  // Renew the lock every 60 seconds.
  private readonly lockRenewalIntervalMs = 60 * 1000;

  constructor(
    private readonly redisService: RedisService,
    private readonly jobSyncService: JobSyncService,
    private readonly jobSyncLockService: JobSyncLockService,
  ) {}

  onModuleInit(): void {
    this.worker = new Worker<JobSyncQueuePayload>(
      JOB_SYNC_QUEUE,
      async (job: Job<JobSyncQueuePayload>) => this.processJob(job),
      {
        connection: this.redisService.client,
        concurrency: 5,
      },
    );

    this.worker.on('completed', (job) => {
      this.logger.log(
        `Job ${job.id} completed for ${job.data.companyName}`,
      );
    });

    this.worker.on('failed', (job, error) => {
      this.logger.error(
        `Job ${job?.id ?? 'unknown'} failed: ${error.message}`,
      );
    });

    this.worker.on('error', (error) => {
      this.logger.error(`BullMQ worker error: ${error.message}`);
    });

    this.logger.log('Job Sync Worker started successfully');
  }

  private async processJob(job: Job<JobSyncQueuePayload>) {
    const { sourceId, sourceKey, companyName } = job.data;

    if (job.name !== JOB_SYNC_JOB) {
      throw new Error(`Unsupported job type: ${job.name}`);
    }

    const lockToken = await this.jobSyncLockService.acquire(sourceId);

    if (!lockToken) {
      this.logger.warn(
        `Skipping duplicate sync task for ${companyName}`,
      );

      return {
        success: false,
        skipped: true,
        reason: 'SYNC_ALREADY_RUNNING',
        sourceId,
        companyName,
      };
    }

    let renewalInProgress = false;

    const renewalTimer = setInterval(async () => {
      if (renewalInProgress) {
        return;
      }

      renewalInProgress = true;

      try {
        const renewed = await this.jobSyncLockService.renew(
          sourceId,
          lockToken,
        );

        if (renewed) {
          this.logger.debug(
            `Renewed sync lock for ${companyName}`,
          );
        } else {
          this.logger.error(
            `Sync lock ownership lost for ${companyName}`,
          );
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);

        this.logger.error(
          `Failed to renew sync lock for ${companyName}: ${message}`,
        );
      } finally {
        renewalInProgress = false;
      }
    }, this.lockRenewalIntervalMs);

    renewalTimer.unref();

    try {
      this.logger.log(
        `Processing sync for ${companyName}. Attempt ${job.attemptsMade + 1}`,
      );

      const result = await this.jobSyncService.syncSource(
        sourceKey,
        companyName,
      );

      this.logger.log(
        `Sync finished for ${companyName}. Source ID: ${sourceId}`,
      );

      return result;
    } finally {
      clearInterval(renewalTimer);

      await this.jobSyncLockService.release(sourceId, lockToken);
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
      this.logger.log('Job Sync Worker stopped');
    }
  }
}
