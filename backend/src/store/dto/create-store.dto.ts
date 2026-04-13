import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsEnum,
} from 'class-validator';
import { StoreTemplate } from 'src/generated/prisma/enums';

export class CreateStoreDto {
  @ApiProperty({ example: 'Paws & Claws' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Premium pet supplies and accessories' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/logos/store.png' })
  @IsOptional()
  @IsUrl()
  logoUrl?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/thumbnails/store.jpg',
  })
  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @ApiPropertyOptional({
    enum: StoreTemplate,
    example: StoreTemplate.DEFAULT,
    description: 'Store page template style',
  })
  @IsOptional()
  @IsEnum(StoreTemplate)
  template?: StoreTemplate;

  @ApiProperty({ example: 'abc123' })
  @IsString()
  @IsNotEmpty()
  userId: string;
}
