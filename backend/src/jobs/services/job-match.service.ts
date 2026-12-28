import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import { StorageService } from '../../infrastructure/storage/storage.service.js';
import { ResumeTextExtractorService } from '../../resume-parser/services/resume-text-extractor.service.js';
import { JobMatchAnalyzerService } from '../../ai/services/job-match-analyzer.service.js';

@Injectable()
export class JobMatchService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly storageService: StorageService,
    private readonly textExtractor: ResumeTextExtractorService,
    private readonly jobMatchAnalyzer: JobMatchAnalyzerService,
  ) {}

  async matchResumeWithJob(userId: string, jobId: string, resumeId: string) {
    // 1. Verify that the resume belongs to the authenticated user.
    const resume = await this.prismaService.client.orm.public.Resume
      .where({ id: resumeId, userId })
      .select('id', 'fileName', 'fileUrl', 'mimeType')
      .first();

    if (!resume) {
      throw new NotFoundException('Resume not found');
    }

    // 2. Fetch the job.
    const job = await this.prismaService.client.orm.public.Job
      .where({ id: jobId, status: 'ACTIVE' })
      .select(
        'id',
        'title',
        'company',
        'description',
        'location',
        'applicationUrl',
      )
      .first();

    if (!job) {
      throw new NotFoundException('Active job not found');
    }

    // 3. Download and extract the resume.
    const buffer = await this.storageService.downloadFile(resume.fileUrl);

    const resumeText = await this.textExtractor.extractText(
      buffer,
      resume.mimeType,
    );

    // 4. Analyze resume against the job description.
    const analysis = await this.jobMatchAnalyzer.analyze(
      resumeText,
      job.description,
    );

    // 5. Return matching result.
    return {
      success: true,
      message: 'Resume and job matching completed successfully',
      job: {
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        applicationUrl: job.applicationUrl,
      },
      resume: {
        id: resume.id,
        fileName: resume.fileName,
      },
      analysis,
    };
  }
}