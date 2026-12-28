
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateJobSourceDto {
  @IsOptional()
  @IsString()
  @IsIn(['GREENHOUSE', 'LEVER', 'ASHBY'])
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  companyName?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['https'] })
  baseUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
