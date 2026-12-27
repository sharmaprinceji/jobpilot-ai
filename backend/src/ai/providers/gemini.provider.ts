import {
    Injectable,
    InternalServerErrorException,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

import type {
    GenerateTextOptions,
    LLMProvider,
} from '../interfaces/llm-provider.interface.js';

@Injectable()
export class GeminiProvider implements LLMProvider {
    private readonly logger = new Logger(GeminiProvider.name);
    private readonly client: GoogleGenAI;
    private readonly model: string;

    constructor(private readonly configService: ConfigService) {
        const apiKey = this.configService.getOrThrow<string>('GEMINI_API_KEY');

        this.model =
            this.configService.get<string>('GEMINI_MODEL') ??
            'gemini-3.8-flash';

        this.client = new GoogleGenAI({ apiKey });
    }

    async generateText(
        prompt: string,
        options: GenerateTextOptions = {},
    ): Promise<string> {
        try {
            const response = await this.client.models.generateContent({
                model: this.model,
                contents: prompt,
                config: {
                    systemInstruction: options.systemInstruction,
                    temperature: options.temperature ?? 0.2,
                    maxOutputTokens: options.maxOutputTokens ?? 4096,
                },
            });

            const text = response.text;

            if (!text?.trim()) {
                throw new Error('Gemini returned an empty response');
            }

            return text.trim();
        } catch (error) {
            const apiError = error as {
                message?: string;
                status?: number;
            };

            this.logger.error(
                `Gemini API failed. Status: ${apiError.status ?? 'unknown'}, Message: ${apiError.message ?? 'Unknown error'
                }`,
            );

            if (apiError.status === 429 || apiError.status === 503) {
                throw new ServiceUnavailableException(
                    'Gemini service is temporarily unavailable.',
                );
            }

            throw new InternalServerErrorException(
                'Unable to generate AI response',
            );
        }
    }
}