import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class JobSyncHistoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createRun(sourceId: string) {
    return this.prisma.client.orm.public.JobSyncRun
      .select(
        'id',
        'sourceId',
        'status',
        'fetched',
        'inserted',
        'updated',
        'skipped',
        'errorMessage',
        'startedAt',
        'completedAt',
      )
      .create({
        sourceId,
        status: 'RUNNING',
        fetched: 0,
        inserted: 0,
        updated: 0,
        skipped: 0,
      });
  }

  async completeRun(
    runId: string,
    result: {
      fetched: number;
      inserted: number;
      updated: number;
      skipped: number;
    },
  ) {
    return this.prisma.client.orm.public.JobSyncRun
      .where({ id: runId })
      .updateFirst({
        status: 'SUCCESS',
        fetched: result.fetched,
        inserted: result.inserted,
        updated: result.updated,
        skipped: result.skipped,
        completedAt: new Date(),
      });
  }

  async failRun(runId: string, errorMessage: string) {
    return this.prisma.client.orm.public.JobSyncRun
      .where({ id: runId })
      .updateFirst({
        status: 'FAILED',
        errorMessage: errorMessage.slice(0, 2000),
        completedAt: new Date(),
      });
  }

  async findBySource(
    sourceId: string,
    page = 1,
    limit = 20,
  ) {
    const offset = (page - 1) * limit;

    return this.prisma.client.orm.public.JobSyncRun
      .where({ sourceId })
      .orderBy((run) => run.startedAt.desc())
      .limit(limit)
      .offset(offset)
      .all();
  }
}