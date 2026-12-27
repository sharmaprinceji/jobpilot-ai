import { Injectable } from '@nestjs/common';
import { GeminiProvider } from './providers/gemini.provider.js';
import type { GenerateTextOptions } from './interfaces/llm-provider.interface.js';

@Injectable()
export class AIService {
  constructor(private readonly geminiProvider: GeminiProvider) {}

  async generateText(
    prompt: string,
    options?: GenerateTextOptions,
  ): Promise<string> {
    return this.geminiProvider.generateText(prompt, options);
  }
}