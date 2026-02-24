import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class CreateSubCategoryNameDto {
  @ApiProperty({
    description: 'Name of the subcategory',
    example: 'Dog Food',
  })
  @IsString()
  @IsNotEmpty({ message: 'Subcategory name is required' })
  name: string;
}

export class CreateCategoryDto {
  @ApiProperty({ description: 'Name of the category', example: 'Dogs' })
  @IsString()
  @IsNotEmpty({ message: 'Category name is required' })
  name: string;

  @ApiPropertyOptional({
    description: 'List of subcategories to create with the category',
    type: [CreateSubCategoryNameDto],
    example: [{ name: 'Dog Food' }, { name: 'Dog Toys' }],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSubCategoryNameDto)
  subcategories?: CreateSubCategoryNameDto[];
}
