import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

/**
 * A single line a customer wants to buy. Pricing is resolved server-side from
 * the product and its store sale — the client only chooses what and how many.
 */
export class OrderItemInputDto {
  @ApiProperty({ example: 1, description: 'ID of the product to order' })
  @IsInt()
  productId: number;

  @ApiProperty({ example: 2, description: 'Quantity to order (at least 1)' })
  @IsInt()
  @Min(1)
  quantity: number;
}
