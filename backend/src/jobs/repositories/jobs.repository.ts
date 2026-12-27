
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { NormalizedJob } from '../interfaces/normalized-job.interface.js';
import { or } from '@prisma/orm-postgres/orm-client';

@Injectable()
export class JobsRepository {
    constructor(private readonly prisma: PrismaService) { }

    async findSourceByKey(sourceKey: string) {
        return this.prisma.client.orm.public.JobSource
            .where({ sourceKey })
            .first();
    }


    async upsertJob(sourceId: string, job: NormalizedJob) {
        const existing = await this.prisma.client.orm.public.Job
            .where({
                sourceId,
                externalId: job.externalId,
            })
            .first();

        const data = {
            title: job.title,
            company: job.company,
            location: job.location,
            workMode: job.workMode,
            employmentType: job.employmentType,
            description: job.description,
            applicationUrl: job.applicationUrl,
            experienceMin: job.experienceMin,
            experienceMax: job.experienceMax,
            salaryMin: job.salaryMin,
            salaryMax: job.salaryMax,
            salaryCurrency: job.salaryCurrency,
            postedAt: job.postedAt,
            sourceUpdatedAt: job.sourceUpdatedAt,
            status: 'ACTIVE',
            lastSeenAt: new Date(),
        };

        if (existing) {
            await this.prisma.client.orm.public.Job
                .where({ id: existing.id })
                .updateFirst(data);

            return { action: 'updated' as const };
        }

        await this.prisma.client.orm.public.Job
            .select(
                'id',
                'externalId',
                'title',
                'company',
                'applicationUrl',
            )
            .create({
                sourceId,
                externalId: job.externalId,
                ...data,
                firstSeenAt: new Date(),
            });

        return { action: 'inserted' as const };
    }


    async updateSourceSyncTime(sourceId: string) {
        return this.prisma.client.orm.public.JobSource
            .where({ id: sourceId })
            .updateFirst({
                lastSyncedAt: new Date(),
            });
    }


    async findJobs(page: number, limit: number) {
        const offset = (page - 1) * limit;

        return this.prisma.client.orm.public.Job
            .where({ status: 'ACTIVE' })
            .orderBy((job) => job.createdAt.desc())
            .limit(limit)
            .offset(offset)
            .all();
    }

    async findJobById(id: string) {
        return this.prisma.client.orm.public.Job
            .where({
                id,
                status: 'ACTIVE',
            })
            .first();
    }


async searchJobs(filters: {
  q?: string;
  location?: string;
  workMode?: string;
  employmentType?: string;
  minExperience?: number;
  maxExperience?: number;
  page: number;
  limit: number;
}) {
  const offset = (filters.page - 1) * filters.limit;

  let query = this.prisma.client.orm.public.Job
    .where({ status: 'ACTIVE' });

  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim()}%`;

    query = query.where((job) =>
      or(
        job.title.ilike(pattern),
        job.company.ilike(pattern),
      ),
    );
  }

  if (filters.location?.trim()) {
    query = query.where((job) =>
      job.location.ilike(`%${filters.location!.trim()}%`),
    );
  }

  if (filters.workMode?.trim()) {
    query = query.where((job) =>
      job.workMode.ilike(`%${filters.workMode!.trim()}%`),
    );
  }

  if (filters.employmentType?.trim()) {
    query = query.where((job) =>
      job.employmentType.ilike(
        `%${filters.employmentType!.trim()}%`,
      ),
    );
  }

  if (filters.minExperience !== undefined) {
    query = query.where((job) =>
      job.experienceMax.gte(filters.minExperience!),
    );
  }

  if (filters.maxExperience !== undefined) {
    query = query.where((job) =>
      job.experienceMin.lte(filters.maxExperience!),
    );
  }

  return query
    .orderBy((job) => job.createdAt.desc())
    .limit(filters.limit)
    .offset(offset)
    .all();
}


async findActiveJobsForMatching() {
  return this.prisma.client.orm.public.Job
    .where({ status: 'ACTIVE' })
    .orderBy((job) => job.createdAt.desc())
    .limit(500)
    .all();
}



}
