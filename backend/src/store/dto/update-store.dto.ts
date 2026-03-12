import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { CreateStoreDto } from './create-store.dto';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { StoreStatus } from 'src/generated/prisma/enums';

export class UpdateStoreDto extends PartialType(CreateStoreDto) {
  @ApiPropertyOptional({
    example: 'ACTIVE',
    enum: ['ACTIVE', 'PENDING', 'SUSPENDED', 'REJECTED'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['ACTIVE', 'PENDING', 'SUSPENDED', 'REJECTED'])
  currentStatus?: StoreStatus;
}
