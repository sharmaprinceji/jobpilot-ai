
import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prismaService: PrismaService,
  ) {}

  @Get()
  async checkHealth() {
    try {
      // Perform a lightweight database query.
      await this.prismaService.client.orm.public.User
        .where({
          id: '00000000-0000-0000-0000-000000000000',
        })
        .first();

      return {
        status: 'ok',
        service: 'jobpilot-api',
        database: 'connected',
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'jobpilot-api',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
