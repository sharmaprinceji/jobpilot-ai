
import {
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../infrastructure/storage/storage.service.js';
import { ResumeFileValidator } from './dto/resume-file.validator.js';
import { ResumeTextExtractorService } from
    '../resume-parser/services/resume-text-extractor.service.js';


@Injectable()
export class ResumeService {
    private readonly logger = new Logger(ResumeService.name);

    constructor(
        private readonly prismaService: PrismaService,
        private readonly storageService: StorageService,
        private readonly fileValidator: ResumeFileValidator,
        private readonly textExtractor: ResumeTextExtractorService,
    ) { }

    // Upload resume to S3 and save metadata in PostgreSQL.
    async uploadResume(userId: string, file: Express.Multer.File) {
        await this.fileValidator.validate(file);

        const { key } = await this.storageService.uploadFile(file, userId);

        try {
            const resume = await this.prismaService.client.orm.public.Resume
                .select(
                    'id',
                    'fileName',
                    'fileUrl',
                    'mimeType',
                    'fileSize',
                    'version',
                    'isDefault',
                    'createdAt',
                )
                .create({
                    userId,
                    fileName: file.originalname,
                    fileUrl: key,
                    mimeType: file.mimetype,
                    fileSize: BigInt(file.size),
                });

            return {
                message: 'Resume uploaded successfully',
                resume: {
                    ...resume,
                    fileSize: Number(resume.fileSize),
                },
            };
        } catch (error) {
            // Remove the S3 object if metadata creation fails.
            try {
                await this.storageService.deleteFile(key);
            } catch (cleanupError) {
                this.logger.error(
                    'Failed to clean up S3 object after database failure',
                    cleanupError,
                );
            }

            throw error;
        }
    }

    // List only the authenticated user's resumes.
    async getMyResumes(userId: string) {
        const resumes = await this.prismaService.client.orm.public.Resume
            .where({ userId })
            .select(
                'id',
                'fileName',
                'mimeType',
                'fileSize',
                'version',
                'isDefault',
                'createdAt',
                'updatedAt',
            )
            .orderBy((resume) => resume.createdAt.desc())
            .all();

        return {
            count: resumes.length,
            resumes: resumes.map((resume) => ({
                ...resume,
                fileSize: Number(resume.fileSize),
            })),
        };
    }

    // Generate a short-lived signed download URL.
    async getDownloadUrl(userId: string, resumeId: string) {
        const resume = await this.prismaService.client.orm.public.Resume
            .where({ id: resumeId, userId })
            .select('id', 'fileName', 'fileUrl')
            .first();

        if (!resume) {
            throw new NotFoundException('Resume not found');
        }

        const downloadUrl = await this.storageService.getDownloadUrl(
            resume.fileUrl,
        );

        return {
            fileName: resume.fileName,
            downloadUrl,
            expiresIn: 300,
        };
    }

    // Make one resume the user's default resume.
    async setDefaultResume(userId: string, resumeId: string) {
        const updatedResume = await this.prismaService.client.transaction(
            async (tx) => {
                await tx.orm.public.Resume
                    .where({ userId })
                    .updateAll({ isDefault: false });

                const resume = await tx.orm.public.Resume
                    .where({ id: resumeId, userId })
                    .updateFirst({ isDefault: true });

                if (!resume) {
                    throw new NotFoundException('Resume not found');
                }

                return resume;
            },
        );

        return {
            message: 'Default resume updated successfully',
            resumeId: updatedResume.id,
            isDefault: updatedResume.isDefault,
        };
    }

    // Delete resume metadata and its S3 object.
    async deleteResume(userId: string, resumeId: string) {
        const deletedResume = await this.prismaService.client.transaction(
            async (tx) => {
                const resume = await tx.orm.public.Resume
                    .where({ id: resumeId, userId })
                    .first();

                if (!resume) {
                    throw new NotFoundException('Resume not found');
                }

                await tx.orm.public.Resume
                    .where({ id: resumeId, userId })
                    .deleteFirst();

                // If the default resume is deleted, promote the newest remaining one.
                if (resume.isDefault) {
                    const nextResume = await tx.orm.public.Resume
                        .where({ userId })
                        .orderBy((item) => item.createdAt.desc())
                        .first();

                    if (nextResume) {
                        await tx.orm.public.Resume
                            .where({ id: nextResume.id, userId })
                            .updateFirst({ isDefault: true });
                    }
                }

                return resume;
            },
        );

        try {
            await this.storageService.deleteFile(deletedResume.fileUrl);
        } catch (error) {
            // Database deletion has succeeded; log S3 cleanup for later retry.
            this.logger.error(
                `S3 cleanup failed for deleted resume ${resumeId}`,
                error,
            );
        }

        return {
            message: 'Resume deleted successfully',
            resumeId,
        };
    }


    async analyzeResume(userId: string, resumeId: string) {
        // 1. Verify that this resume belongs to the authenticated user.
        const resume = await this.prismaService.client.orm.public.Resume
            .where({ id: resumeId, userId })
            .select(
                'id',
                'fileName',
                'fileUrl',
                'mimeType',
                'fileSize',
            )
            .first();

        if (!resume) {
            throw new NotFoundException('Resume not found');
        }

        // 2. Download the private S3 object.
        const buffer = await this.storageService.downloadFile(
            resume.fileUrl,
        );

        // 3. Extract text from PDF or DOCX.
        const extractedText = await this.textExtractor.extractText(
            buffer,
            resume.mimeType,
        );

        // 4. Return the extraction result.
        return {
            message: 'Resume text extracted successfully',
            resumeId: resume.id,
            fileName: resume.fileName,
            extractedText,
            characterCount: extractedText.length,
        };
    }

}
