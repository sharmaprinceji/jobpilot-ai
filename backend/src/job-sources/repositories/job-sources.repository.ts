
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';


@Injectable()
export class JobSourcesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    name: string;
    companyName: string;
    sourceKey: string;
    baseUrl?: string;
    isActive?: boolean;
  }) {
    return this.prisma.client.orm.public.JobSource
      .select(
        'id',
        'name',
        'companyName',
        'sourceKey',
        'baseUrl',
        'isActive',
        'lastSyncedAt',
        'createdAt',
        'updatedAt',
      )
      .create({
        name: data.name,
        companyName: data.companyName,
        sourceKey: data.sourceKey,
        baseUrl: data.baseUrl ?? null,
        isActive: data.isActive ?? true,
      });
  }

  async findAll() {
    return this.prisma.client.orm.public.JobSource
      .orderBy((source) => source.createdAt.desc())
      .all();
  }

  async findById(id: string) {
    return this.prisma.client.orm.public.JobSource
      .where({ id })
      .first();
  }

  async findByKey(sourceKey: string) {
    return this.prisma.client.orm.public.JobSource
      .where({ sourceKey })
      .first();
  }

  async update(
    id: string,
    data: {
      name?: string;
      companyName?: string;
      baseUrl?: string;
      isActive?: boolean;
    },
  ) {
    return this.prisma.client.orm.public.JobSource
      .where({ id })
      .updateFirst(data);
  }
}
