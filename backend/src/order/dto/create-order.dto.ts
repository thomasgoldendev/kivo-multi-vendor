import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({ example: 'Algiers' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'Algiers' })
  @IsString()
  @IsNotEmpty()
  state: string;

  @ApiProperty({ example: 'Algeria' })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiProperty({ example: '16000' })
  @IsString()
  @IsNotEmpty()
  zipCode: string;

  @ApiProperty({ example: '12 Rue des Fleurs' })
  @IsString()
  @IsNotEmpty()
  streetAddress: string;

  @ApiPropertyOptional({ example: 'Leave at the door' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: 'abc123' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  storeId: number;

  @ApiProperty({ example: 49.99 })
  @IsNumber()
  @IsNotEmpty()
  totalAmount: number;
}
