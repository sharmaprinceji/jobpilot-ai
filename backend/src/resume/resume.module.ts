
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { StorageModule } from '../infrastructure/storage/storage.module.js';
import { ResumeController } from './resume.controller.js';
import { ResumeService } from './resume.service.js';
import { ResumeFileValidator } from './dto/resume-file.validator.js';


@Module({
  imports: [
    AuthModule,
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
