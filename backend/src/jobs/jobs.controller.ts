import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';

import { SyncJobsDto } from './dto/sync-jobs.dto.js';
import { ListJobsDto } from './dto/list-jobs.dto.js';
import { SearchJobsDto } from './dto/search-jobs.dto.js';

import { JobSyncService } from './services/job-sync.service.js';
import { JobsQueryService } from './services/jobs-query.service.js';
import { JobSearchService } from './services/job-search.service.js';

@Controller('jobs')
export class JobsController {
  constructor(
    private readonly jobSyncService: JobSyncService,
    private readonly jobsQueryService: JobsQueryService,
    private readonly jobSearchService: JobSearchService,
  ) {}

  // Public: Search jobs
  // Keep this before the dynamic :id route.
  @Get('search')
  async search(@Query() filters: SearchJobsDto) {
    return this.jobSearchService.search(filters);
  }

  // Public: List active jobs
  @Get()
  async findAll(@Query() query: ListJobsDto) {
    return this.jobsQueryService.findAll(
      query.page,
      query.limit,
    );
  }

  // Public: Get job details
  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobsQueryService.findOne(id);
  }

  // Protected: Admin-only job synchronization
  @Post('sources/:sourceKey/sync')
  @UseGuards(JwtAuthGuard)
  async syncSource(
    @Param('sourceKey') sourceKey: string,
    @Body() dto: SyncJobsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const allowedRoles = ['SUPER_ADMIN', 'ADMIN'];

    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenException(
        'Only administrators can synchronize job sources',
      );
    }

    return this.jobSyncService.syncSource(
      sourceKey,
      dto.companyName,
    );
  }
}
