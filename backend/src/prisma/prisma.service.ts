
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { db } from './db.js';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  // Reuse the single Prisma 8 client.
  readonly client = db;

  async onModuleInit(): Promise<void> {
    try {
      await this.client.connect();

      this.logger.log('PostgreSQL database connected successfully');
    } catch (error) {
      this.logger.error('PostgreSQL database connection failed', error);
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();

    this.logger.log('PostgreSQL database connection closed');
  }
}
