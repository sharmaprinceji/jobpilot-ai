
import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';

import { JobRecommendationService } from './services/job-recommendation.service.js';

@Controller('jobs')
@UseGuards(JwtAuthGuard)
export class JobRecommendationController {
  constructor(
    private readonly recommendationService: JobRecommendationService,
  ) {}

  @Get('recommended')
  async getRecommendations(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.recommendationService.getRecommendations(user.id);
  }
}
