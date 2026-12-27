
import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';

import { createRequire } from 'node:module';
import { extractRawText } from 'mammoth';

const require = createRequire(import.meta.url);

const pdfParse = require('pdf-parse') as (
  buffer: Buffer,
) => Promise<{ text: string }>;

@Injectable()
export class ResumeTextExtractorService {
  async extractText(
    buffer: Buffer,
    mimeType: string,
  ): Promise<string> {
    if (!buffer || buffer.length === 0) {
      throw new BadRequestException('Resume file is empty');
    }

    try {
      let extractedText: string;

      switch (mimeType) {
        case 'application/pdf':
          extractedText = await this.extractPdf(buffer);
          break;

        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
          extractedText = await this.extractDocx(buffer);
          break;

        default:
          throw new BadRequestException(
            'Only PDF and DOCX resumes are supported',
          );
      }

      const normalizedText = this.normalizeText(extractedText);

      if (normalizedText.length < 30) {
        throw new BadRequestException(
          'Unable to extract sufficient text from resume. The document may be scanned or empty.',
        );
      }

      return normalizedText;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to extract resume text',
      );
    }
  }

  private async extractPdf(buffer: Buffer): Promise<string> {
    const result = await pdfParse(buffer);
    return result.text;
  }

  private async extractDocx(buffer: Buffer): Promise<string> {
    const result = await extractRawText({ buffer });
    return result.value;
  }

  private normalizeText(text: string): string {
    return text
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}
