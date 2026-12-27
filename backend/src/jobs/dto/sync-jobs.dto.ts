import { IsString, MaxLength, MinLength } from 'class-validator';

export class SyncJobsDto {
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  companyName: string;
}