
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateJobSourceDto {
  @IsString()
  @IsIn(['GREENHOUSE', 'LEVER', 'ASHBY'])
  name!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  companyName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(150)
  sourceKey!: string;

  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['https'] })
  baseUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
