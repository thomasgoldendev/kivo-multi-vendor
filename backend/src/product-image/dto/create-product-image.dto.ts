import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';

export class CreateProductImageDto {
  @ApiProperty({ example: 'https://cdn.example.com/images/product.jpg' })
  @IsUrl()
  @IsNotEmpty()
  url: string;

  @ApiPropertyOptional({ example: 'Front view of the product' })
  @IsOptional()
  @IsString()
  alt?: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  productId: number;
}
