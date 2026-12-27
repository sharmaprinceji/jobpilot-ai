
import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { JobPreferencesController } from './job-preferences.controller.js';
import { JobPreferencesService } from './job-preferences.service.js';

@Module({
  imports: [AuthModule],
  controllers: [JobPreferencesController],
  providers: [JobPreferencesService],
  exports: [JobPreferencesService],
})
export class JobPreferencesModule {}
