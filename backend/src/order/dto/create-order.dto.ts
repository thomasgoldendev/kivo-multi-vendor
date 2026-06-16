import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { OrderItemInputDto } from './order-item-input.dto';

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

  // userId is taken from the authenticated session, never the request body.
  // totalAmount, storeId, and per-item pricing are derived server-side from
  // the items below to prevent price tampering and order spoofing.
  @ApiProperty({ type: [OrderItemInputDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items: OrderItemInputDto[];
}
