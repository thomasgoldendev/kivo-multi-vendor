import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { StoreStatus, StoreStatusReason } from 'src/generated/prisma/client';

export class CreateStoreStatusLogDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  storeId: number;

  @ApiProperty({ enum: StoreStatus, example: StoreStatus.PENDING })
  @IsEnum(StoreStatus)
  status: StoreStatus;

  @ApiPropertyOptional({
    enum: StoreStatusReason,
    example: StoreStatusReason.EMAIL_VERIFICATION,
  })
  @IsOptional()
  @IsEnum(StoreStatusReason)
  reason?: StoreStatusReason;

  @ApiProperty({ example: 'Email not verified' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ example: 'Please verify your email within 48 hours.' })
  @IsOptional()
  @IsString()
  description?: string;
}
