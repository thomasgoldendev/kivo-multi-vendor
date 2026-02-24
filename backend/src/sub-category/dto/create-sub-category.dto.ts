import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class CreateSubCategoryProductDto {
  @ApiProperty({
    description: 'Name of the product',
    example: 'Premium Chicken Kibble',
  })
  @IsString()
  @IsNotEmpty({ message: 'Product name is required' })
  name: string;

  @ApiProperty({
    description: 'Description of the product',
    example: 'High-protein dry food for adult dogs, made with real chicken',
  })
  @IsString()
  @IsNotEmpty({ message: 'Product description is required' })
  description: string;

  @ApiProperty({ description: 'Actual price of the product', example: 29.99 })
  @IsNumber()
  @IsNotEmpty({ message: 'Product price is required' })
  price: number;

  @ApiProperty({
    description: 'Display price shown to customers',
    example: 34.99,
  })
  @IsNumber()
  @IsNotEmpty({ message: 'Product display price is required' })
  displayPrice: number;
}

export class CreateSubCategoryDto {
  @ApiProperty({
    description: 'Name of the subcategory',
    example: 'Dog Food',
  })
  @IsString()
  @IsNotEmpty({ message: 'Subcategory name is required' })
  name: string;

  @ApiProperty({ description: 'ID of the parent category', example: 1 })
  @IsInt()
  @IsNotEmpty({ message: 'Category ID is required' })
  categoryId: number;

  @ApiPropertyOptional({
    description: 'List of products to create with the subcategory',
    type: [CreateSubCategoryProductDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSubCategoryProductDto)
  products?: CreateSubCategoryProductDto[];
}
