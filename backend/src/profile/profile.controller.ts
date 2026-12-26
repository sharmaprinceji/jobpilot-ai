
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { ProfileService } from './profile.service.js';

import { CreateProfileDto } from './dto/create-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';

type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateProfileDto,
  ) {
    return this.profileService.createProfile(
      request.user.id,
      dto,
    );
  }

  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getMyProfile(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.profileService.getMyProfile(
      request.user.id,
    );
  }

  @Patch('me')
  @HttpCode(HttpStatus.OK)
  async updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateProfile(
      request.user.id,
      dto,
    );
  }
}
