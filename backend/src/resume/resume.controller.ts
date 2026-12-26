
import {
    Controller,
    Get,
    Param,
    Post,
    UploadedFile,
    UseGuards,
    UseInterceptors,
    Req,
    BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { ResumeService } from './resume.service.js';



type AuthenticatedRequest = Request & {
    user: AuthenticatedUser;
};

@Controller('resumes')
@UseGuards(JwtAuthGuard)
export class ResumeController {
    constructor(
        private readonly resumeService: ResumeService,
    ) { }

    @Post()
    @UseInterceptors(
        FileInterceptor('file', {
            limits: {
                fileSize: 5 * 1024 * 1024,
                files: 1,
            },
        }),
    )
    async uploadResume(
        @Req() request: AuthenticatedRequest,
        @UploadedFile() file: Express.Multer.File,
    ) {
        if (!file) {
            throw new BadRequestException('Resume file is required');
        }

        return this.resumeService.uploadResume(
            request.user.id,
            file,
        );
    }

    @Get()
    async getMyResumes(
        @Req() request: AuthenticatedRequest,
    ) {
        return this.resumeService.getMyResumes(
            request.user.id,
        );
    }

    @Get(':id/download')
    async downloadResume(
        @Req() request: AuthenticatedRequest,
        @Param('id') resumeId: string,
    ) {
        return this.resumeService.getDownloadUrl(
            request.user.id,
            resumeId,
        );
    }
}
