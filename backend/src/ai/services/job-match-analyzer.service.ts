
import {
    BadGatewayException,
    BadRequestException,
    Injectable,
    Logger,
} from '@nestjs/common';

import { AIService } from '../ai.service.js';

import type {
    JobMatchAnalysis,
} from '../interfaces/job-match-analysis.interface.js';

import {
    buildJobMatchPrompt,
    JOB_MATCH_SYSTEM_PROMPT,
} from '../prompts/job-match-analysis.prompt.js';

import {
    JOB_MATCH_RESPONSE_SCHEMA,
} from '../schemas/job-match-response.schema.js';

@Injectable()
export class JobMatchAnalyzerService {
    private readonly logger = new Logger(JobMatchAnalyzerService.name);

    constructor(
        private readonly aiService: AIService,
    ) { }

    async analyze(
        resumeText: string,
        jobDescription: string,
    ): Promise<JobMatchAnalysis> {
        if (!resumeText?.trim()) {
            throw new BadRequestException('Resume text is required');
        }

        if (!jobDescription?.trim()) {
            throw new BadRequestException('Job description is required');
        }

        if (resumeText.length > 60_000) {
            throw new BadRequestException('Resume text is too large');
        }

        if (jobDescription.length > 30_000) {
            throw new BadRequestException('Job description is too large');
        }

        try {
            // Generate the actual prompt string.
            const jobMatchPrompt = buildJobMatchPrompt(
                resumeText,
                jobDescription,
            );

            const response = await this.aiService.generateText(
                jobMatchPrompt,
                {
                    systemInstruction: JOB_MATCH_SYSTEM_PROMPT,
                    temperature: 0.1,
                    maxOutputTokens: 4096,
                    responseMimeType: 'application/json',
                    responseJsonSchema: JOB_MATCH_RESPONSE_SCHEMA,
                },
            );

            this.logger.debug(
                `Gemini job match response received. Length: ${response.length}`,
            );

            return this.parseResponse(response);
        } catch (error) {
            if (
                error instanceof BadRequestException ||
                error instanceof BadGatewayException
            ) {
                throw error;
            }

            this.logger.error(
                'Job match analysis failed',
                error instanceof Error ? error.stack : String(error),
            );

            throw new BadGatewayException(
                'Unable to analyze job matching right now',
            );
        }
    }


    private parseResponse(response: string): JobMatchAnalysis {
        if (!response?.trim()) {
            this.logger.error('Gemini returned an empty response');
            throw new BadGatewayException('AI returned an empty response');
        }

        try {
            let cleaned = response.trim();

            // Remove Markdown code fences.
            cleaned = cleaned
                .replace(/^```(?:json)?\s*/i, '')
                .replace(/\s*```$/i, '')
                .trim();

            // Extract JSON if Gemini adds introductory or trailing text.
            const start = cleaned.indexOf('{');
            const end = cleaned.lastIndexOf('}');

            if (start === -1 || end === -1 || end < start) {
                throw new Error('No JSON object found in Gemini response');
            }

            cleaned = cleaned.slice(start, end + 1);

            this.logger.error(
                `Invalid JSON context: ${cleaned.slice(1400, 1600)}`,
            );

            const parsed: unknown = JSON.parse(cleaned);

            if (
                typeof parsed === 'object' &&
                parsed !== null &&
                !Array.isArray(parsed)
            ) {
                const data = parsed as Record<string, unknown>;

                const experience = data['experienceMatch'];

                if (
                    typeof experience === 'object' &&
                    experience !== null &&
                    !Array.isArray(experience)
                ) {
                    const experienceData =
                        experience as Record<string, unknown>;

                    experienceData['candidateExperience'] =
                        this.normalizeExperience(
                            experienceData['candidateExperience'],
                        );
                }
            }

            const errors = this.getValidationErrors(parsed);

            if (errors.length > 0) {
                this.logger.error(
                    `Gemini validation errors: ${errors.join('; ')}`,
                );

                throw new Error(
                    `Invalid response fields: ${errors.join(', ')}`,
                );
            }

            return parsed as JobMatchAnalysis;
        } catch (error) {
            this.logger.error(
                'Gemini response parsing failed',
                error instanceof Error ? error.message : String(error),
            );

            throw new BadGatewayException(
                'AI returned an invalid job matching response',
            );
        }
    }

    private getValidationErrors(value: unknown): string[] {
        const errors: string[] = [];

        if (
            typeof value !== 'object' ||
            value === null ||
            Array.isArray(value)
        ) {
            return ['Response must be a JSON object'];
        }

        const data = value as Record<string, unknown>;

        if (
            typeof data['overallScore'] !== 'number' ||
            !Number.isInteger(data['overallScore']) ||
            data['overallScore'] < 0 ||
            data['overallScore'] > 100
        ) {
            errors.push('overallScore must be an integer between 0 and 100');
        }

        if (
            !['EXCELLENT', 'GOOD', 'MODERATE', 'LOW'].includes(
                String(data['matchLevel']),
            )
        ) {
            errors.push('Invalid matchLevel');
        }

        if (typeof data['summary'] !== 'string') {
            errors.push('summary must be a string');
        }

        const arrayFields = [
            'matchedSkills',
            'missingSkills',
            'additionalSkills',
            'strengths',
            'gaps',
            'recommendations',
            'suggestedImprovements',
        ];

        for (const field of arrayFields) {
            if (!this.isStringArray(data[field])) {
                errors.push(`${field} must be an array of strings`);
            }
        }

        const experience = data['experienceMatch'];

        if (
            typeof experience !== 'object' ||
            experience === null ||
            Array.isArray(experience)
        ) {
            errors.push('experienceMatch must be an object');
        } else {
            const exp = experience as Record<string, unknown>;

            if (
                !(
                    exp['candidateExperience'] === null ||
                    (
                        typeof exp['candidateExperience'] === 'number' &&
                        Number.isFinite(exp['candidateExperience']) &&
                        exp['candidateExperience'] >= 0
                    )
                )
            ) {
                errors.push('experienceMatch.candidateExperience must be a number or null');
            }

            if (
                !(
                    exp['requiredExperience'] === null ||
                    typeof exp['requiredExperience'] === 'string'
                )
            ) {
                errors.push('experienceMatch.requiredExperience must be a string or null');
            }

            if (typeof exp['assessment'] !== 'string') {
                errors.push('experienceMatch.assessment must be a string');
            }
        }

        const qualification = data['qualificationMatch'];

        if (
            typeof qualification !== 'object' ||
            qualification === null ||
            Array.isArray(qualification)
        ) {
            errors.push('qualificationMatch must be an object');
        } else {
            const qual = qualification as Record<string, unknown>;

            if (typeof qual['assessment'] !== 'string') {
                errors.push('qualificationMatch.assessment must be a string');
            }

            if (!this.isStringArray(qual['details'])) {
                errors.push('qualificationMatch.details must be an array of strings');
            }
        }

        return errors;
    }


    private isStringArray(value: unknown): value is string[] {
        return (
            Array.isArray(value) &&
            value.every(
                (item) => typeof item === 'string',
            )
        );
    }

    private normalizeExperience(value: unknown): number | null {
        if (value === null || value === undefined) {
            return null;
        }

        if (
            typeof value === 'number' &&
            Number.isFinite(value) &&
            value >= 0
        ) {
            return value;
        }

        if (typeof value === 'string') {
            const normalized = value.trim();

            // Accept values such as "2", "2.5", "2 years", "2.5 yrs".
            const match = normalized.match(
                /^(\d+(?:\.\d+)?)\s*(?:years?|yrs?)?$/i,
            );

            if (match?.[1]) {
                const parsed = Number(match[1]);

                if (Number.isFinite(parsed) && parsed >= 0) {
                    return parsed;
                }
            }
        }

        // Unknown or unavailable experience should not be invented.
        return null;
    }

    private isValidAnalysis(
        value: unknown,
    ): value is JobMatchAnalysis {
        if (
            typeof value !== 'object' ||
            value === null ||
            Array.isArray(value)
        ) {
            return false;
        }

        const data = value as Record<string, unknown>;

        // Overall score validation.
        if (
            typeof data['overallScore'] !== 'number' ||
            !Number.isInteger(data['overallScore']) ||
            data['overallScore'] < 0 ||
            data['overallScore'] > 100
        ) {
            return false;
        }

        // Match level validation.
        if (
            !['EXCELLENT', 'GOOD', 'MODERATE', 'LOW'].includes(
                String(data['matchLevel']),
            )
        ) {
            return false;
        }

        if (
            typeof data['summary'] !== 'string' ||
            !data['summary'].trim()
        ) {
            return false;
        }

        // Array field validation.
        const arrayFields = [
            'matchedSkills',
            'missingSkills',
            'additionalSkills',
            'strengths',
            'gaps',
            'recommendations',
            'suggestedImprovements',
        ];

        if (
            !arrayFields.every((field) =>
                this.isStringArray(data[field]),
            )
        ) {
            return false;
        }

        // Experience match validation.
        const experience = data['experienceMatch'];

        if (
            typeof experience !== 'object' ||
            experience === null ||
            Array.isArray(experience)
        ) {
            return false;
        }

        const experienceData =
            experience as Record<string, unknown>;

        const candidateExperience =
            experienceData['candidateExperience'];

        if (
            !(
                candidateExperience === null ||
                (
                    typeof candidateExperience === 'number' &&
                    Number.isFinite(candidateExperience) &&
                    candidateExperience >= 0
                )
            ) ||
            !(
                experienceData['requiredExperience'] === null ||
                typeof experienceData['requiredExperience'] === 'string'
            ) ||
            typeof experienceData['assessment'] !== 'string'
        ) {
            return false;
        }

        // Qualification match validation.
        const qualification = data['qualificationMatch'];

        if (
            typeof qualification !== 'object' ||
            qualification === null ||
            Array.isArray(qualification)
        ) {
            return false;
        }

        const qualificationData =
            qualification as Record<string, unknown>;

        return (
            typeof qualificationData['assessment'] === 'string' &&
            this.isStringArray(qualificationData['details'])
        );
    }
}
