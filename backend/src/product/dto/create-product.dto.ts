import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({
    description: 'Name of the product',
    example: 'Interactive Feather Wand',
  })
  @IsString()
  @IsNotEmpty({ message: 'Product name is required' })
  name: string;

  @ApiProperty({
    description: 'Description of the product',
    example:
      'Retractable feather wand toy to keep your cat entertained for hours',
  })
  @IsString()
  @IsNotEmpty({ message: 'Product description is required' })
  description: string;

  @ApiProperty({ description: 'Available stock quantity', example: 100 })
  @IsInt()
  @IsNotEmpty({ message: 'Stock is required' })
  stock: number;

  @ApiProperty({ description: 'Actual price of the product', example: 12.99 })
  @IsNumber()
  @IsNotEmpty({ message: 'Product price is required' })
  price: number;

  @ApiProperty({
    description: 'Display price shown to customers',
    example: 15.99,
  })
  @IsNumber()
  @IsNotEmpty({ message: 'Product display price is required' })
  displayPrice: number;

  @ApiProperty({
    description: 'ID of the subcategory this product belongs to',
    example: 1,
  })
  @IsInt()
  @IsNotEmpty({ message: 'Subcategory ID is required' })
  subcategoryId: number;

  @ApiProperty({
    description: 'ID of the store this product belongs to',
    example: 1,
  })
  @IsInt()
  @IsNotEmpty({ message: 'Store ID is required' })
  storeId: number;

  @ApiPropertyOptional({
    description: 'List of product tag IDs to attach',
    type: [Number],
    example: [1, 2, 3],
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  tagIds?: number[];
}
