
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateJobPreferenceDto {
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  targetRoles?: string[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  preferredCities?: string[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  preferredWorkModes?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  minExperience?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxExperience?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  expectedSalaryMin?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  expectedSalaryMax?: number;
}
