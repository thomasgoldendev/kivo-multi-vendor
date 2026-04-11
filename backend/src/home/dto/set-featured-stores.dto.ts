import { IsArray, IsInt, ArrayMaxSize, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class FeaturedStoreItem {
  @ApiProperty()
  @IsInt()
  storeId: number;

  @ApiProperty()
  @IsInt()
  position: number;
}

export class SetFeaturedStoresDto {
  @ApiProperty({ type: [FeaturedStoreItem] })
  @IsArray()
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => FeaturedStoreItem)
  items: FeaturedStoreItem[];
}
