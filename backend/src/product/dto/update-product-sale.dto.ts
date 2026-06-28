import {
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

/** Set or clear a single product's sale (mirrors the store sale, without a label). */
export class UpdateProductSaleDto {
  @IsBoolean()
  saleEnabled!: boolean;

  @IsInt()
  @Min(1)
  @Max(90)
  saleDiscountPercent!: number;

  @IsOptional()
  @IsISO8601()
  saleEndsAt!: string | null;
}
