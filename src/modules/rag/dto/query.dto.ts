import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryDto {
  @IsString()
  question: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  k?: number = 5; // number of jobs to retrieve
}
