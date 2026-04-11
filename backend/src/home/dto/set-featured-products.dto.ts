import { IsArray, IsInt, ArrayMaxSize, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class FeaturedProductItem {
  @ApiProperty()
  @IsInt()
  productId: number;

  @ApiProperty()
  @IsInt()
  position: number;
}

export class SetFeaturedProductsDto {
  @ApiProperty({ type: [FeaturedProductItem] })
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => FeaturedProductItem)
  items: FeaturedProductItem[];
}
