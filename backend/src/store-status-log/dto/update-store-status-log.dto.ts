import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { CreateStoreStatusLogDto } from './create-store-status-log.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateStoreStatusLogDto extends PartialType(
  CreateStoreStatusLogDto,
) {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isResolved?: boolean;
}
