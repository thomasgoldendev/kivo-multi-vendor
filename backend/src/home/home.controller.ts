import { Controller, Get, Put, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { HomeService } from './home.service';
import { SetFeaturedProductsDto } from './dto/set-featured-products.dto';
import { SetFeaturedStoresDto } from './dto/set-featured-stores.dto';
import { Public } from 'src/auth/public.decorator';
import { Roles } from 'src/auth/roles.decorator';

@ApiTags('Home')
@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get('featured')
  @Public()
  @ApiOperation({
    summary: 'Get featured products and stores for the home page',
  })
  getFeatured() {
    return this.homeService.getFeatured();
  }

  @Get('featured/ids')
  @Public()
  @ApiOperation({
    summary: 'Get currently selected featured product and store IDs',
  })
  async getFeaturedIds() {
    const [productIds, storeIds] = await Promise.all([
      this.homeService.getFeaturedProductIds(),
      this.homeService.getFeaturedStoreIds(),
    ]);
    return { productIds, storeIds };
  }

  @Put('featured/products')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Replace the featured product list (Admin)' })
  setFeaturedProducts(@Body() dto: SetFeaturedProductsDto) {
    return this.homeService.setFeaturedProducts(dto.items);
  }

  @Put('featured/stores')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Replace the featured store list (Admin)' })
  setFeaturedStores(@Body() dto: SetFeaturedStoresDto) {
    return this.homeService.setFeaturedStores(dto.items);
  }
}
