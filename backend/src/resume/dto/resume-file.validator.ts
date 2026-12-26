
import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { fileTypeFromBuffer } from 'file-type';
import JSZip from 'jszip';

@Injectable()
export class ResumeFileValidator {
  private readonly maxFileSize = 5 * 1024 * 1024;

  async validate(file: Express.Multer.File): Promise<void> {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('Resume file is required');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        'Resume file cannot exceed 5 MB',
      );
    }

    const detected = await fileTypeFromBuffer(file.buffer);

    if (detected?.mime === 'application/pdf') {
      if (file.buffer.subarray(0, 5).toString() !== '%PDF-') {
        throw new BadRequestException('Invalid PDF file');
      }
      return;
    }

    // DOCX is a ZIP archive. Verify its required Office files.
    if (
      detected?.mime === 'application/zip' ||
      file.buffer.subarray(0, 2).toString('hex') === '504b'
    ) {
      try {
        const zip = await JSZip.loadAsync(file.buffer);

        const hasContentTypes =
          Boolean(zip.file('[Content_Types].xml'));

        const hasWordDocument =
          Boolean(zip.file('word/document.xml'));

        if (hasContentTypes && hasWordDocument) {
          return;
        }
      } catch {
        // Invalid ZIP/DOCX archive.
      }
    }

    throw new BadRequestException(
      'Only valid PDF and DOCX resumes are supported',
    );
  }
}
