import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString } from 'class-validator';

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
}
