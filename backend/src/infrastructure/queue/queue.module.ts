
import { Module } from '@nestjs/common';
import { Queue } from 'bullmq';
import { RedisModule } from './redis.module.js';
import { RedisService } from './redis.service.js';
import { JOB_SYNC_QUEUE } from './queue.constants.js';

export const JOB_SYNC_QUEUE_PROVIDER = 'JOB_SYNC_QUEUE_PROVIDER';

@Module({
  imports: [RedisModule],
  providers: [
    {
      provide: JOB_SYNC_QUEUE_PROVIDER,
      inject: [RedisService],
      useFactory: (redisService: RedisService) => {
        return new Queue(JOB_SYNC_QUEUE, {
          connection: redisService.client,
          defaultJobOptions: {
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 5000,
            },
            removeOnComplete: {
              age: 86400,
              count: 1000,
            },
            removeOnFail: {
              age: 604800,
              count: 2000,
            },
          },
        });
      },
    },
  ],
  exports: [JOB_SYNC_QUEUE_PROVIDER],
})
export class QueueModule {}
