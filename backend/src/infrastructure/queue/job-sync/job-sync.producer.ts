
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Queue } from 'bullmq';

import {
  JOB_SYNC_JOB,
  JOB_SYNC_QUEUE,
} from '../queue.constants.js';

import { JOB_SYNC_QUEUE_PROVIDER } from '../queue.module.js';

export interface JobSyncQueuePayload {
  sourceId: string;
  sourceKey: string;
  companyName: string;
}

@Injectable()
export class JobSyncProducer {
  private readonly logger = new Logger(JobSyncProducer.name);

  constructor(
    @Inject(JOB_SYNC_QUEUE_PROVIDER)
    private readonly queue: Queue,
  ) {}

  async enqueueSource(payload: JobSyncQueuePayload) {
    const jobId = `job-sync-${payload.sourceId}`;

    // Check whether a task for this source already exists.
    const existingJob = await this.queue.getJob(jobId);

    if (existingJob) {
      const state = await existingJob.getState();

      // Do not enqueue another task while one is pending or running.
      if (
        state === 'waiting' ||
        state === 'active' ||
        state === 'delayed' ||
        state === 'prioritized' ||
        state === 'waiting-children'
      ) {
        this.logger.warn(
          `Sync already queued for ${payload.companyName}. Existing job: ${jobId}`,
        );

        return {
          jobId,
          queue: JOB_SYNC_QUEUE,
          sourceId: payload.sourceId,
          companyName: payload.companyName,
          status: 'ALREADY_QUEUED',
        };
      }

      // Completed or finally failed jobs should not block future syncs.
      if (state === 'completed' || state === 'failed') {
        await existingJob.remove();
      }
    }

    const job = await this.queue.add(
      JOB_SYNC_JOB,
      payload,
      {
        jobId,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    );

    this.logger.log(
      `Job sync queued for ${payload.companyName}. Job ID: ${job.id}`,
    );

    return {
      jobId: job.id,
      queue: JOB_SYNC_QUEUE,
      sourceId: payload.sourceId,
      companyName: payload.companyName,
      status: 'QUEUED',
    };
  }
}
