import { Controller, Get } from '@nestjs/common';
import { AIService } from './ai.service.js';

@Controller('ai')
export class AIController {
  constructor(private readonly aiService: AIService) {}

  @Get('test')
  async testGemini() {
    const response = await this.aiService.generateText(
      'Reply with exactly: Gemini integration successful.',
      {
        temperature: 0,
        maxOutputTokens: 50,
      },
    );

    return {
      success: true,
      provider: 'Google Gemini',
      response,
    };
  }
}