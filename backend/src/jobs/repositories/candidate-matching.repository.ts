
import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class CandidateMatchingRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async findCandidateProfile(userId: string) {
    const profile = await this.prisma.client.orm.public.CandidateProfile
      .where({ userId })
      .first();

    const preferences = await this.prisma.client.orm.public.JobPreference
      .where({ userId })
      .first();

    return {
      profile,
      preferences,
    };
  }
}
