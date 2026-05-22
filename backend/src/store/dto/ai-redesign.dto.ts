import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AiRedesignDto {
  @IsString()
  @MaxLength(300)
  prompt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  storeName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  storeDescription?: string;
}
