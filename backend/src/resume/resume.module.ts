import { Module } from '@nestjs/common';

import { ResumeController } from './resume.controller.js';
import { ResumeService } from './resume.service.js';
import { ResumeFileValidator } from './dto/resume-file.validator.js';

import { ResumeParserModule } from '../resume-parser/resume-parser.module.js';
import { StorageModule } from '../infrastructure/storage/storage.module.js';

@Module({
  imports: [
    ResumeParserModule,
    StorageModule,
  ],
  controllers: [ResumeController],
  providers: [
    ResumeService,
    ResumeFileValidator,
  ],
  exports: [ResumeService],
})
export class ResumeModule {}