import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional } from 'class-validator';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { VerificationStatus } from 'src/generated/prisma/client';

export class ProductDashboardQueryDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by verification status',
    enum: VerificationStatus,
  })
  @IsOptional()
  @IsEnum(VerificationStatus)
  verificationStatus?: VerificationStatus;

  @ApiPropertyOptional({ description: 'Filter to a single store' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  storeId?: number;
}
