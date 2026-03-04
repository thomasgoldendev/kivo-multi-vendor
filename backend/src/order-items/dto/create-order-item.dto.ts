import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber } from 'class-validator';

export class CreateOrderItemDto {
  @ApiProperty({ example: 1, description: 'ID of the order' })
  @IsInt()
  @IsNotEmpty()
  orderId: number;

  @ApiProperty({ example: 1, description: 'ID of the product' })
  @IsInt()
  @IsNotEmpty()
  productId: number;

  @ApiProperty({ example: 2 })
  @IsInt()
  @IsNotEmpty()
  quantity: number;

  @ApiProperty({
    example: 12.99,
    description: 'Price per unit at time of order',
  })
  @IsNumber()
  @IsNotEmpty()
  unitPrice: number;

  @ApiProperty({ example: 25.98, description: 'quantity * unitPrice' })
  @IsNumber()
  @IsNotEmpty()
  subtotal: number;
}
