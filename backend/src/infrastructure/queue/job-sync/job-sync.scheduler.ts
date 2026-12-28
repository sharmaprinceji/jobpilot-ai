
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { randomUUID } from 'node:crypto';

import { RedisService } from '../redis.service.js';
import { JobSourcesService } from '../../../job-sources/services/job-sources.service.js';
import { JobSyncProducer } from './job-sync.producer.js';

@Injectable()
export class JobSyncScheduler {
  private readonly logger = new Logger(JobSyncScheduler.name);

  private readonly lockKey = 'jobpilot:scheduler:job-sync:lock';

  private readonly lockDurationMs = 5 * 60 * 1000;

  constructor(
    private readonly redisService: RedisService,
    private readonly jobSourcesService: JobSourcesService,
    private readonly jobSyncProducer: JobSyncProducer,
  ) {}

  @Cron(CronExpression.EVERY_6_HOURS, {
    timeZone: 'Asia/Kolkata',
  })
  async scheduleJobSynchronization(): Promise<void> {
    const lockToken = randomUUID();

    const lockResult = await this.redisService.client.set(
      this.lockKey,
      lockToken,
      'PX',
      this.lockDurationMs,
      'NX',
    );

    if (lockResult !== 'OK') {
      this.logger.warn(
        'Another backend instance is already running the job sync scheduler',
      );
      return;
    }

    try {
      this.logger.log('Starting scheduled job synchronization');

      const sources = await this.jobSourcesService.findAll();

      const activeSources = sources.filter(
        (source) => source.isActive,
      );

      this.logger.log(
        `Found ${activeSources.length} active job sources`,
      );

      for (const source of activeSources) {
        try {
          await this.jobSyncProducer.enqueueSource({
            sourceId: source.id,
            sourceKey: source.sourceKey,
            companyName: source.companyName,
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);

          this.logger.error(
            `Failed to enqueue ${source.companyName}: ${message}`,
          );
        }
      }

      this.logger.log(
        'Scheduled job synchronization enqueue completed',
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      this.logger.error(
        `Job synchronization scheduling failed: ${message}`,
      );
    } finally {
      await this.releaseSchedulerLock(lockToken);
    }
  }

  private async releaseSchedulerLock(
    lockToken: string,
  ): Promise<void> {
    const script = `
      if redis.call('GET', KEYS[1]) == ARGV[1] then
        return redis.call('DEL', KEYS[1])
      end
      return 0
    `;

    try {
      await this.redisService.client.eval(
        script,
        1,
        this.lockKey,
        lockToken,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      this.logger.error(
        `Failed to release scheduler lock: ${message}`,
      );
    }
  }
}
