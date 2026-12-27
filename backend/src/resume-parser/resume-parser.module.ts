import { Module } from '@nestjs/common';
import { ResumeTextExtractorService } from './services/resume-text-extractor.service.js';

@Module({
  controllers:[],
  providers: [ResumeTextExtractorService],
  exports: [ResumeTextExtractorService],
})
export class ResumeParserModule {}