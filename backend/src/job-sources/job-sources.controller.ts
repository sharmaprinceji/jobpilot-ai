import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
  Query
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';

import { CreateJobSourceDto } from './dto/create-job-source.dto.js';
import { UpdateJobSourceDto } from './dto/update-job-source.dto.js';
import { JobSourcesService } from './services/job-sources.service.js';
import { ListSyncHistoryDto } from './dto/list-sync-history.dto.js';

@Controller('job-sources')
@UseGuards(JwtAuthGuard)
export class JobSourcesController {
  constructor(
    private readonly jobSourcesService: JobSourcesService,
  ) {}

  private checkAdmin(user: AuthenticatedUser) {
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      throw new ForbiddenException(
        'Only administrators can manage job sources',
      );
    }
  }

  @Post()
  async create(
    @Body() dto: CreateJobSourceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.checkAdmin(user);
    return this.jobSourcesService.create(dto);
  }

  @Get()
  async findAll(@CurrentUser() user: AuthenticatedUser) {
    this.checkAdmin(user);
    return this.jobSourcesService.findAll();
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.checkAdmin(user);
    return this.jobSourcesService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJobSourceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.checkAdmin(user);
    return this.jobSourcesService.update(id, dto);
  }

  @Post(':id/sync')
  async sync(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    this.checkAdmin(user);
    return this.jobSourcesService.sync(id);
  }

  @Get(':id/sync-history')
async getSyncHistory(
  @Param('id', ParseUUIDPipe) id: string,
  @Query() query: ListSyncHistoryDto,
  @CurrentUser() user: AuthenticatedUser,
) {
  this.checkAdmin(user);

  return this.jobSourcesService.getSyncHistory(
    id,
    query.page,
    query.limit,
  );
}
}