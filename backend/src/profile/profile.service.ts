
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

import { CreateProfileDto } from './dto/create-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

@Injectable()
export class ProfileService {
  constructor(
    private readonly prismaService: PrismaService,
  ) {}

  // CREATE PROFILE
  async createProfile(
    userId: string,
    dto: CreateProfileDto,
  ) {
    const existingProfile =
      await this.prismaService.client.orm.public.CandidateProfile
        .where({ userId })
        .first();

    if (existingProfile) {
      throw new ConflictException(
        'Candidate profile already exists',
      );
    }

    const profile =
      await this.prismaService.client.orm.public.CandidateProfile
        .create({
          userId,
          fullName: dto.fullName.trim(),
          phone: dto.phone,
          headline: dto.headline,
          summary: dto.summary,
          location: dto.location,
          totalExperience: dto.totalExperience,
          skills: dto.skills ?? [],
        });

    return {
      message: 'Candidate profile created successfully',
      profile,
    };
  }

  // GET MY PROFILE
  async getMyProfile(userId: string) {
    const profile =
      await this.prismaService.client.orm.public.CandidateProfile
        .where({ userId })
        .first();

    if (!profile) {
      throw new NotFoundException(
        'Candidate profile not found',
      );
    }

    return {
      message: 'Candidate profile fetched successfully',
      profile,
    };
  }

  // UPDATE MY PROFILE
  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ) {
    const updateData = {
      ...dto,
      ...(dto.fullName !== undefined
        ? { fullName: dto.fullName.trim() }
        : {}),
    };

    if (Object.keys(updateData).length === 0) {
      throw new ConflictException(
        'Provide at least one field to update',
      );
    }

    const updatedProfile =
      await this.prismaService.client.orm.public.CandidateProfile
        .where({ userId })
        .updateFirst(updateData);

    if (!updatedProfile) {
      throw new NotFoundException(
        'Candidate profile not found',
      );
    }

    return {
      message: 'Candidate profile updated successfully',
      profile: updatedProfile,
    };
  }
}
