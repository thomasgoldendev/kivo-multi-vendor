import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateProductTagDto {
  @ApiProperty({
    description: 'Name of the product tag',
    example: 'Grain-Free',
  })
  @IsString()
  @IsNotEmpty()
  name: string;
}
