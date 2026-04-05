import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { StoreStatus, StoreStatusReason } from 'src/generated/prisma/enums';

export class ChangeStoreStatusDto {
  @ApiProperty({ enum: StoreStatus, example: 'ACTIVE' })
  @IsEnum(StoreStatus)
  status: StoreStatus = 'PENDING';

  @ApiPropertyOptional({ enum: StoreStatusReason, example: 'STORE_ACTIVATION' })
  @IsOptional()
  @IsEnum(StoreStatusReason)
  reason?: StoreStatusReason;

  @ApiProperty({ example: 'Store approved' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional({ example: 'All documents verified successfully.' })
  @IsOptional()
  @IsString()
  description?: string;
}
