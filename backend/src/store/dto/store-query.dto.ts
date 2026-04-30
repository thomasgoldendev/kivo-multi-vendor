import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { StoreStatus } from 'src/generated/prisma/client';

export class StoreQueryDto extends PaginationDto {}

export class StoreDashboardQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: StoreStatus })
  @IsOptional()
  @IsEnum(StoreStatus)
  status?: StoreStatus;
}
