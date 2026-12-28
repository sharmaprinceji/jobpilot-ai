import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AIController } from './ai.controller.js';
import { AIService } from './ai.service.js';
import { GeminiProvider } from './providers/gemini.provider.js';
import { ResumeAnalyzerService } from './services/resume-analyzer.service.js';
import { JobMatchAnalyzerService } from './services/job-match-analyzer.service.js';

@Module({
  imports: [ConfigModule],
  controllers: [AIController],
  providers: [
    GeminiProvider,
    AIService,
    ResumeAnalyzerService,
     JobMatchAnalyzerService,
  ],
  exports: [
    AIService,
    GeminiProvider,
    ResumeAnalyzerService,
     JobMatchAnalyzerService,
  ],
})
export class AiModule {}