import type { Express } from 'express';
import {
    Injectable,
    InternalServerErrorException,
    Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import {
    DeleteObjectCommand,
    GetObjectCommand,
    PutObjectCommand,
    S3Client,
} from '@aws-sdk/client-s3';


@Injectable()
export class StorageService {
    private readonly logger = new Logger(StorageService.name);
    private readonly s3: S3Client;
    private readonly bucket: string;

    constructor(private readonly config: ConfigService) {
        const region = this.config.getOrThrow<string>('AWS_REGION');

        this.bucket =
            this.config.getOrThrow<string>('AWS_S3_BUCKET');

        this.s3 = new S3Client({ region });
    }

    async uploadFile(
        file: Express.Multer.File,
        userId: string,
    ): Promise<{ key: string }> {
        const extension = file.originalname.split('.').pop()?.toLowerCase();

        if (!extension || !['pdf', 'docx'].includes(extension)) {
            throw new InternalServerErrorException(
                'Unsupported resume extension',
            );
        }

        const key = `resumes/${userId}/${randomUUID()}.${extension}`;

        try {
            await this.s3.send(
                new PutObjectCommand({
                    Bucket: this.bucket,
                    Key: key,
                    Body: file.buffer,
                    ContentType: file.mimetype,
                    ContentLength: file.size,
                    ServerSideEncryption: 'AES256',
                }),
            );

            return { key };
        } catch (error) {
            this.logger.error('S3 resume upload failed', error);
            throw new InternalServerErrorException(
                'Unable to upload resume',
            );
        }
    }

    //   async getDownloadUrl(key: string): Promise<string> {
    //     const command = new PutObjectCommand({
    //       Bucket: this.bucket,
    //       Key: key,
    //     });

    //     try {
    //       const getCommand = new (await import('@aws-sdk/client-s3'))
    //         .GetObjectCommand({
    //           Bucket: this.bucket,
    //           Key: key,
    //         });

    //       return await getSignedUrl(this.s3, getCommand, {
    //         expiresIn: 300,
    //       });
    //     } catch (error) {
    //       this.logger.error('Unable to create resume download URL', error);
    //       throw new InternalServerErrorException(
    //         'Unable to generate download URL',
    //       );
    //     }
    //   }

    async getDownloadUrl(key: string): Promise<string> {
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        try {
            return await getSignedUrl(this.s3, command, {
                expiresIn: 300,
            });
        } catch (error) {
            this.logger.error('Unable to create resume download URL', error);

            throw new InternalServerErrorException(
                'Unable to generate download URL',
            );
        }
    }

    async deleteFile(key: string): Promise<void> {
        try {
            await this.s3.send(
                new DeleteObjectCommand({
                    Bucket: this.bucket,
                    Key: key,
                }),
            );
        } catch (error) {
            this.logger.error('S3 resume deletion failed', error);
            throw new InternalServerErrorException(
                'Unable to delete resume',
            );
        }
    }


    async downloadFile(key: string): Promise<Buffer> {
        try {
            const response = await this.s3.send(
                new GetObjectCommand({
                    Bucket: this.bucket,
                    Key: key,
                }),
            );

            if (!response.Body) {
                throw new Error('S3 returned an empty response body');
            }

            const bytes = await response.Body.transformToByteArray();

            return Buffer.from(bytes);
        } catch (error) {
            this.logger.error(
                `Failed to download resume from S3: ${key}`,
                error,
            );

            throw new InternalServerErrorException(
                'Unable to download resume for processing',
            );
        }
    }

}
