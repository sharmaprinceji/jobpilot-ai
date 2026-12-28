import { Module } from '@nestjs/common';

import { ResumeController } from './resume.controller.js';
import { ResumeService } from './resume.service.js';
import { ResumeFileValidator } from './dto/resume-file.validator.js';

import { ResumeParserModule } from '../resume-parser/resume-parser.module.js';
import { StorageModule } from '../infrastructure/storage/storage.module.js';
import { AiModule } from '../ai/ai.module.js';
import { ResumeAnalysisRepository } from './repositories/resume-analysis.repository.js';
import { ResumeAnalysisPersistenceService } from './services/resume-analysis-persistence.service.js';

@Module({
  imports: [
    ResumeParserModule,
    StorageModule,
    AiModule,
  ],
  controllers: [ResumeController],
  providers: [
    ResumeService,
    ResumeFileValidator,
    ResumeAnalysisRepository,
  ResumeAnalysisPersistenceService,
  ],
  exports: [ResumeService],
})
export class ResumeModule {}