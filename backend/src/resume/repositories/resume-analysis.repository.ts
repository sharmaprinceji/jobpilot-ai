import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ResumeAnalysisRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findCached(
    resumeId: string,
    contentHash: string,
    promptVersion: string,
  ) {
    return this.prismaService.client.orm.public.ResumeAnalysis
      .where({
        resumeId,
        contentHash,
        promptVersion,
      })
      .first();
  }

  async create(data: {
    resumeId: string;
    contentHash: string;
    analysisJson: string;
    model: string;
    promptVersion: string;
  }) {
    return this.prismaService.client.orm.public.ResumeAnalysis
      .select(
        'id',
        'resumeId',
        'contentHash',
        'model',
        'promptVersion',
        'createdAt',
      )
      .create(data);
  }
}