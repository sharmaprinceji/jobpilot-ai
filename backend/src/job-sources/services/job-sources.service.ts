import {
    Injectable,
    ConflictException,
    NotFoundException,
} from '@nestjs/common';

import { JobSourcesRepository } from '../repositories/job-sources.repository.js';
import { JobSyncService } from '../../jobs/services/job-sync.service.js';

import type { CreateJobSourceDto } from '../dto/create-job-source.dto.js';
import type { UpdateJobSourceDto } from '../dto/update-job-source.dto.js';
import { JobSyncHistoryRepository } from '../../jobs/repositories/job-sync-history.repository.js';
import { JobSyncProducer } from '../../infrastructure/queue/job-sync/job-sync.producer.js';



@Injectable()
export class JobSourcesService {
    constructor(
        private readonly repository: JobSourcesRepository,
        private readonly jobSyncService: JobSyncService,
        private readonly syncHistoryRepository: JobSyncHistoryRepository,
        private readonly jobSyncProducer: JobSyncProducer,
    ) { }

    async create(dto: CreateJobSourceDto) {
        const existing = await this.repository.findByKey(dto.sourceKey);

        if (existing) {
            throw new ConflictException(
                `Job source already exists: ${dto.sourceKey}`,
            );
        }

        return this.repository.create(dto);
    }

    async findAll() {
        return this.repository.findAll();
    }

    async findOne(id: string) {
        const source = await this.repository.findById(id);

        if (!source) {
            throw new NotFoundException(`Job source not found: ${id}`);
        }

        return source;
    }

    async update(id: string, dto: UpdateJobSourceDto) {
        await this.findOne(id);

        return this.repository.update(id, dto);
    }

    async sync(id: string) {
        const source = await this.findOne(id);

        if (!source.isActive) {                  
            throw new ConflictException(
                'Cannot sync an inactive job source',
            );
        }

        return this.jobSyncProducer.enqueueSource({
            sourceId: source.id,
            sourceKey: source.sourceKey,
            companyName: source.companyName,
        });
    }

    async getSyncHistory(
        id: string,
        page = 1,
        limit = 20,
    ) {
        const source = await this.findOne(id);

        const runs = await this.syncHistoryRepository.findBySource(
            source.id,
            page,
            limit,
        );

        return {
            success: true,
            source: {
                id: source.id,
                companyName: source.companyName,
                sourceType: source.name,
                sourceKey: source.sourceKey,
            },
            page,
            limit,
            totalReturned: runs.length,
            history: runs,
        };
    }
}