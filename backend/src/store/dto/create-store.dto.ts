import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';
import { StoreStatus } from 'src/generated/prisma/enums';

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
    example: 'ACTIVE',
    enum: ['ACTIVE', 'PENDING', 'SUSPENDED', 'REJECTED'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['ACTIVE', 'PENDING', 'SUSPENDED', 'REJECTED'])
  currentStatus?: StoreStatus;

  @ApiProperty({ example: 'abc123' })
  @IsString()
  @IsNotEmpty()
  userId: string;
}
