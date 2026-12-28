import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';

import { AIService } from '../ai.service.js';
import type { ResumeAnalysis } from '../interfaces/resume-analysis.interface.js';
import {
  buildResumeAnalysisPrompt,
  RESUME_ANALYSIS_SYSTEM_PROMPT,
} from '../prompts/resume-analysis.prompt.js';

@Injectable()
export class ResumeAnalyzerService {
  private readonly logger = new Logger(ResumeAnalyzerService.name);

  constructor(private readonly aiService: AIService) {}

  async analyze(resumeText: string): Promise<ResumeAnalysis> {
    if (!resumeText?.trim()) {
      throw new BadRequestException('Resume text cannot be empty');
    }

    if (resumeText.length > 60_000) {
      throw new BadRequestException(
        'Resume text is too large to analyze. Please use a shorter resume.',
      );
    }

    try {
      const response = await this.aiService.generateText(
        buildResumeAnalysisPrompt(resumeText),
        {
          systemInstruction: RESUME_ANALYSIS_SYSTEM_PROMPT,
          temperature: 0.1,
          maxOutputTokens: 4096,
        },
      );

      return this.parseResponse(response);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      if (error instanceof BadGatewayException) {
        throw error;
      }

      this.logger.error(
        'Resume analysis failed',
        error instanceof Error ? error.stack : String(error),
      );

      throw new BadGatewayException(
        'Unable to analyze resume right now. Please try again later.',
      );
    }
  }

  private parseResponse(response: string): ResumeAnalysis {
    try {
      const cleanedResponse = response
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');

      const parsed: unknown = JSON.parse(cleanedResponse);

      if (!this.isValidAnalysis(parsed)) {
        throw new Error('Gemini returned an invalid resume analysis structure');
      }

      return parsed;
    } catch (error) {
      this.logger.error(
        'Failed to parse Gemini resume analysis response',
        error instanceof Error ? error.message : String(error),
      );

      throw new BadGatewayException(
        'AI returned an invalid resume analysis. Please try again.',
      );
    }
  }

  private isValidAnalysis(value: unknown): value is ResumeAnalysis {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const data = value as Record<string, unknown>;

    return (
      (typeof data['candidateName'] === 'string' ||
        data['candidateName'] === null) &&
      (typeof data['professionalHeadline'] === 'string' ||
        data['professionalHeadline'] === null) &&
      typeof data['professionalSummary'] === 'string' &&
      (typeof data['totalExperienceYears'] === 'number' ||
        data['totalExperienceYears'] === null) &&
      Array.isArray(data['skills']) &&
      Array.isArray(data['experience']) &&
      Array.isArray(data['education']) &&
      Array.isArray(data['projects']) &&
      Array.isArray(data['strengths']) &&
      Array.isArray(data['missingInformation']) &&
      Array.isArray(data['suggestedRoles'])
    );
  }
}