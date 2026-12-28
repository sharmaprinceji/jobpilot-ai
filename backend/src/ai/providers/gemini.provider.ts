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
                    temperature: options.temperature ?? 0.1,
                    maxOutputTokens: options.maxOutputTokens ?? 4096,
                    responseMimeType: options.responseMimeType ?? 'text/plain',
                    responseJsonSchema: options.responseJsonSchema,
                },
            });

            const text = response.text;

            if (!text?.trim()) {
                throw new Error('Gemini returned an empty response');
            }

            return text.trim();
        } catch (error) {
            this.logger.error(
                'Gemini text generation failed',
                error instanceof Error ? error.stack : String(error),
            );

            if (error instanceof ServiceUnavailableException) {
                throw error;
            }

            throw new InternalServerErrorException(
                'Gemini text generation failed',
            );
        }
    }

}