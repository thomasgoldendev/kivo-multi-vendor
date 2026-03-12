import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { ProductStatus } from 'src/generated/prisma/enums';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiPropertyOptional({
    description: 'Product availability status',
    enum: ['AVAILABLE', 'UNAVAILABLE'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['AVAILABLE', 'UNAVAILABLE'])
  status?: ProductStatus;
}
