
import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';

import { JobPreferencesService } from './job-preferences.service.js';
import { UpdateJobPreferenceDto } from './dto/update-job-preference.dto.js';

interface AuthenticatedRequest {
  user: AuthenticatedUser;
}

@Controller('job-preferences')
@UseGuards(JwtAuthGuard)
export class JobPreferencesController {
  constructor(
    private readonly jobPreferencesService: JobPreferencesService,
  ) {}

  @Get()
  async getMyPreferences(
    @Req() request: AuthenticatedRequest,
  ) {
    return {
      message: 'Job preferences fetched successfully',
      data: await this.jobPreferencesService.getMyPreferences(
        request.user.id,
      ),
    };
  }

  @Patch()
  async updateMyPreferences(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateJobPreferenceDto,
  ) {
    return {
      message: 'Job preferences updated successfully',
      data: await this.jobPreferencesService.updateMyPreferences(
        request.user.id,
        dto,
      ),
    };
  }
}
