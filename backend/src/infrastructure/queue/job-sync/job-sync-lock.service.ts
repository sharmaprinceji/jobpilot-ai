
import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { RedisService } from '../redis.service.js';

@Injectable()
export class JobSyncLockService {
  private readonly logger = new Logger(JobSyncLockService.name);

  private readonly lockPrefix = 'jobpilot:job-sync:lock:';

  // Lock expires after 5 minutes if renewal stops.
  private readonly lockDurationMs = 5 * 60 * 1000;

  constructor(private readonly redisService: RedisService) {}

  async acquire(sourceId: string): Promise<string | null> {
    const lockKey = `${this.lockPrefix}${sourceId}`;
    const lockToken = randomUUID();

    const result = await this.redisService.client.set(
      lockKey,
      lockToken,
      'PX',
      this.lockDurationMs,
      'NX',
    );

    if (result !== 'OK') {
      this.logger.warn(`Sync already running for source ${sourceId}`);
      return null;
    }

    this.logger.log(`Acquired sync lock for source ${sourceId}`);

    return lockToken;
  }

  async renew(sourceId: string, lockToken: string): Promise<boolean> {
    const lockKey = `${this.lockPrefix}${sourceId}`;

    // Renew only when this worker still owns the lock.
    const script = `
      if redis.call('GET', KEYS[1]) == ARGV[1] then
        return redis.call('PEXPIRE', KEYS[1], ARGV[2])
      end
      return 0
    `;

    const result = await this.redisService.client.eval(
      script,
      1,
      lockKey,
      lockToken,
      String(this.lockDurationMs),
    );

    return Number(result) === 1;
  }

  async release(sourceId: string, lockToken: string): Promise<void> {
    const lockKey = `${this.lockPrefix}${sourceId}`;

    // Delete only when this worker still owns the lock.
    const script = `
      if redis.call('GET', KEYS[1]) == ARGV[1] then
        return redis.call('DEL', KEYS[1])
      end
      return 0
    `;

    const result = await this.redisService.client.eval(
      script,
      1,
      lockKey,
      lockToken,
    );

    if (Number(result) === 1) {
      this.logger.log(`Released sync lock for source ${sourceId}`);
    } else {
      this.logger.warn(
        `Lock was not released because ownership changed for source ${sourceId}`,
      );
    }
  }
}
