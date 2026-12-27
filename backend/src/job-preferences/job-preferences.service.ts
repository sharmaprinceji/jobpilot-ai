
import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateJobPreferenceDto } from './dto/update-job-preference.dto.js';

@Injectable()
export class JobPreferencesService {
  constructor(
    private readonly prismaService: PrismaService,
  ) {}

  async getMyPreferences(userId: string) {
    const preferences =
      await this.prismaService.client.orm.public.JobPreference
        .where({ userId })
        .first();

    return preferences;
  }

  async updateMyPreferences(
    userId: string,
    dto: UpdateJobPreferenceDto,
  ) {
    const current =
      await this.prismaService.client.orm.public.JobPreference
        .where({ userId })
        .first();

    const minExperience =
      dto.minExperience ?? current?.minExperience ?? 0;

    const maxExperience =
      dto.maxExperience ?? current?.maxExperience ?? 3;

    const expectedSalaryMin =
      dto.expectedSalaryMin ??
      current?.expectedSalaryMin ??
      null;

    const expectedSalaryMax =
      dto.expectedSalaryMax ??
      current?.expectedSalaryMax ??
      null;

    if (minExperience > maxExperience) {
      throw new BadRequestException(
        'Minimum experience cannot exceed maximum experience',
      );
    }

    if (
      expectedSalaryMin !== null &&
      expectedSalaryMax !== null &&
      expectedSalaryMin > expectedSalaryMax
    ) {
      throw new BadRequestException(
        'Minimum expected salary cannot exceed maximum expected salary',
      );
    }

    if (current) {
      const updateData = {
        ...(dto.targetRoles !== undefined && {
          targetRoles: dto.targetRoles,
        }),
        ...(dto.preferredCities !== undefined && {
          preferredCities: dto.preferredCities,
        }),
        ...(dto.preferredWorkModes !== undefined && {
          preferredWorkModes: dto.preferredWorkModes,
        }),
        ...(dto.minExperience !== undefined && {
          minExperience: dto.minExperience,
        }),
        ...(dto.maxExperience !== undefined && {
          maxExperience: dto.maxExperience,
        }),
        ...(dto.expectedSalaryMin !== undefined && {
          expectedSalaryMin: dto.expectedSalaryMin,
        }),
        ...(dto.expectedSalaryMax !== undefined && {
          expectedSalaryMax: dto.expectedSalaryMax,
        }),
      };

      await this.prismaService.client.orm.public.JobPreference
        .where({ userId })
        .updateFirst(updateData);
    } else {
      await this.prismaService.client.orm.public.JobPreference
        .create({
          userId,
          targetRoles: dto.targetRoles ?? [],
          preferredCities: dto.preferredCities ?? [],
          preferredWorkModes: dto.preferredWorkModes ?? [],
          minExperience,
          maxExperience,
          expectedSalaryMin,
          expectedSalaryMax,
        });
    }

    return this.getMyPreferences(userId);
  }
}
