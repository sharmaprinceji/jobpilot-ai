import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AIService } from './ai.service.js';
import { GeminiProvider } from './providers/gemini.provider.js';
import { AIController } from './ai.controller.js';

@Module({
  imports: [ConfigModule],
  controllers: [AIController],
  providers: [GeminiProvider, AIService],
  exports: [AIService, GeminiProvider],
})
export class AiModule {}