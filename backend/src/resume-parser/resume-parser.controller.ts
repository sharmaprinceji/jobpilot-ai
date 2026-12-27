
import {
  Controller,
  Post,
  Get,
  Delete,
  Patch,
  Param,
  ParseUUIDPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { ResumeService } from '../resume/resume.service.js';



@Controller('resumes')
@UseGuards(JwtAuthGuard)
export class ResumeController {
  constructor(
    private readonly resumeService: ResumeService,
  ) {}

  // Upload a resume
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadResume(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!file) {
      throw new BadRequestException('Resume file is required');
    }

    return this.resumeService.uploadResume(user.id, file);
  }

  // Get all resumes belonging to the authenticated user
  @Get()
  async getMyResumes(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resumeService.getMyResumes(user.id);
  }

  // Generate a signed download URL
  @Get(':resumeId/download')
  async getDownloadUrl(
    @Param('resumeId', ParseUUIDPipe) resumeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resumeService.getDownloadUrl(
      user.id,
      resumeId,
    );
  }

  // Set default resume
  @Patch(':resumeId/default')
  async setDefaultResume(
    @Param('resumeId', ParseUUIDPipe) resumeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resumeService.setDefaultResume(
      user.id,
      resumeId,
    );
  }

  // Analyze resume and extract text
  @Post(':resumeId/analyze')
  async analyzeResume(
    @Param('resumeId', ParseUUIDPipe) resumeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resumeService.analyzeResume(
      user.id,
      resumeId,
    );
  }

  // Delete resume
  @Delete(':resumeId')
  async deleteResume(
    @Param('resumeId', ParseUUIDPipe) resumeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.resumeService.deleteResume(
      user.id,
      resumeId,
    );
  }
}
