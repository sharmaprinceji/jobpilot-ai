import {
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ResumeAnalysisRepository } from '../repositories/resume-analysis.repository.js';
import type { ResumeAnalysis } from '../../ai/interfaces/resume-analysis.interface.js';

const PROMPT_VERSION = 'v1';

@Injectable()
export class ResumeAnalysisPersistenceService {
  private readonly logger = new Logger(
    ResumeAnalysisPersistenceService.name,
  );

  constructor(
    private readonly repository: ResumeAnalysisRepository,
    private readonly configService: ConfigService,
  ) {}

  async findCached(
    resumeId: string,
    contentHash: string,
  ): Promise<ResumeAnalysis | null> {
    const record = await this.repository.findCached(
      resumeId,
      contentHash,
      PROMPT_VERSION,
    );

    if (!record) {
      return null;
    }

    try {
      return JSON.parse(record.analysisJson) as ResumeAnalysis;
    } catch (error) {
      this.logger.error(
        `Stored resume analysis is invalid: ${record.id}`,
        error instanceof Error ? error.stack : String(error),
      );

      // A corrupt cache entry must not be treated as valid.
      return null;
    }
  }

  async save(
    resumeId: string,
    contentHash: string,
    analysis: ResumeAnalysis,
  ) {
    const model =
      this.configService.get<string>('GEMINI_MODEL') ??
      'gemini-3.5-flash-lite';

    try {
      return await this.repository.create({
        resumeId,
        contentHash,
        analysisJson: JSON.stringify(analysis),
        model,
        promptVersion: PROMPT_VERSION,
      });
    } catch (error) {
      // Handle simultaneous requests that create the same cache entry.
      const existing = await this.repository.findCached(
        resumeId,
        contentHash,
        PROMPT_VERSION,
      );

      if (existing) {
        return existing;
      }

      throw error;
    }
  }

  getPromptVersion(): string {
    return PROMPT_VERSION;
  }
}