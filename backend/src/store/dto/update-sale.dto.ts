import {
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateSaleDto {
  @IsBoolean()
  saleEnabled!: boolean;

  @IsInt()
  @Min(1)
  @Max(90)
  saleDiscountPercent!: number;

  @IsString()
  @MaxLength(60)
  saleLabel!: string;

  @IsOptional()
  @IsISO8601()
  saleEndsAt!: string | null;
}
