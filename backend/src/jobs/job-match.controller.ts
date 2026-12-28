import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';

import { MatchJobDto } from './dto/match-job.dto.js';
import { JobMatchService } from './services/job-match.service.js';

@Controller('jobs')
@UseGuards(JwtAuthGuard)
export class JobMatchController {
  constructor(
    private readonly jobMatchService: JobMatchService,
  ) {}

  @Post(':jobId/match')
  async matchResumeWithJob(
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Body() dto: MatchJobDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.jobMatchService.matchResumeWithJob(
      user.id,
      jobId,
      dto.resumeId,
    );
  }
}