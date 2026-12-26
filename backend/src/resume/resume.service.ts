
import {
  Injectable,
  NotImplementedException,
} from '@nestjs/common';

import { StorageService } from '../infrastructure/storage/storage.service.js';
import { ResumeFileValidator } from './dto/resume-file.validator.js';


@Injectable()
export class ResumeService {
  constructor(
  private readonly storageService: StorageService,
  private readonly fileValidator: ResumeFileValidator,
) {}

  async uploadResume(
    userId: string,
    file: Express.Multer.File,
  ) {
    await this.fileValidator.validate(file);

    const { key } = await this.storageService.uploadFile(
      file,
      userId,
    );

    return {
      message: 'Resume uploaded to storage successfully',
      storageKey: key,
      fileName: file.originalname,
      fileSize: file.size,
      mimeType: file.mimetype,
    };
  }

  async getMyResumes(userId: string) {
    throw new NotImplementedException(
      'Resume listing will be implemented in the next step',
    );
  }

  async getDownloadUrl(
    userId: string,
    resumeId: string,
  ) {
    throw new NotImplementedException(
      'Resume download will be implemented in the next step',
    );
  }
}
