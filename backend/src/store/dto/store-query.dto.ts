import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationDto } from 'src/common/dto/pagination.dto';

export class StoreQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Search stores by name' })
  @IsOptional()
  @IsString()
  search?: string;
}
