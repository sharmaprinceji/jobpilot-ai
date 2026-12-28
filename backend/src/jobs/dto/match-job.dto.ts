import { IsUUID } from 'class-validator';

export class MatchJobDto {
  @IsUUID()
  resumeId!: string;
}