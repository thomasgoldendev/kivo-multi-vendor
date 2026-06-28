import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UploadedFile,
  UseInterceptors,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiConsumes,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductSaleDto } from './dto/update-product-sale.dto';
import { VerifyProductDto } from './dto/verify-product.dto';
import { ProductDashboardQueryDto } from './dto/product-dashboard-query.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { multerStorage } from 'src/common/multer/multer.config';
import { ApiKeyGuard } from 'src/common/guards/api-key.guard';
import { AiReviewDto } from 'src/common/dto/ai-review.dto';
import { CurrentUser } from 'src/auth/current-user.decorator';
import { Roles } from 'src/auth/roles.decorator';
import { Public } from 'src/auth/public.decorator';

@ApiTags('Products')
@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new product',
    description: 'Creates a product with optional tag IDs',
  })
  create(
    @Body() createProductDto: CreateProductDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.productService.create(createProductDto, user);
  }

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all products',
    description: 'Returns paginated products',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.productService.findAllPaginated(pagination);
  }

  @Get('dashboard')
  @ApiOperation({
    summary: 'Get products for dashboard',
    description: 'Returns paginated products scoped to seller',
  })
  findAllDashboard(
    @Query() query: ProductDashboardQueryDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const userId = user.role === 'SELLER' ? user.id : undefined;
    const includeBanned = user.role === 'ADMIN';
    return this.productService.findAllPaginated(
      query,
      userId,
      includeBanned,
      query.verificationStatus,
      query.storeId,
    );
  }

  @Get('by-categories')
  @Public()
  @ApiOperation({
    summary: 'Get products by multiple categories/subcategories',
    description:
      'Returns paginated products filtered by multiple categoryIds and/or subcategoryIds',
  })
  findByCategories(
    @Query('categoryIds') categoryIds: string | string[] | undefined,
    @Query('subcategoryIds') subcategoryIds: string | string[] | undefined,
    @Query('page') page: string | undefined,
    @Query('limit') limit: string | undefined,
    @Query('sort') sort: string | undefined,
  ) {
    const catIds = (
      Array.isArray(categoryIds)
        ? categoryIds
        : categoryIds
          ? [categoryIds]
          : []
    )
      .map(Number)
      .filter(Boolean);
    const subIds = (
      Array.isArray(subcategoryIds)
        ? subcategoryIds
        : subcategoryIds
          ? [subcategoryIds]
          : []
    )
      .map(Number)
      .filter(Boolean);
    const pagination: PaginationDto = {
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
      sort: (sort as PaginationDto['sort']) ?? 'newest',
    };
    return this.productService.findByCategories(catIds, subIds, pagination);
  }

  @Get('by-category/:categoryId')
  @Public()
  @ApiOperation({
    summary: 'Get products by category',
    description:
      'Returns paginated products that belong to the given category (across all its subcategories)',
  })
  @ApiParam({ name: 'categoryId', type: Number, description: 'Category ID' })
  findByCategory(
    @Param('categoryId') categoryId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.productService.findByCategory(+categoryId, pagination);
  }

  @Get('by-category/:categoryId/subcategory/:subcategoryId')
  @Public()
  @ApiOperation({
    summary: 'Get products by category and subcategory',
    description:
      'Returns paginated products that belong to the given category and subcategory',
  })
  @ApiParam({ name: 'categoryId', type: Number, description: 'Category ID' })
  @ApiParam({
    name: 'subcategoryId',
    type: Number,
    description: 'Subcategory ID',
  })
  findByCategoryAndSubcategory(
    @Param('categoryId') categoryId: string,
    @Param('subcategoryId') subcategoryId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.productService.findByCategoryAndSubcategory(
      +categoryId,
      +subcategoryId,
      pagination,
    );
  }

  @Get('by-store/:storeId/cards')
  @Public()
  @ApiOperation({
    summary: 'Get lean product cards by store',
    description:
      'Returns minimal product data (id, name, displayPrice, stock, thumbnail) for store page cards',
  })
  @ApiParam({ name: 'storeId', type: Number, description: 'Store ID' })
  findByStoreCards(
    @Param('storeId') storeId: string,
    @Query('subcategoryIds') subcategoryIds: string | string[] | undefined,
    @Query('page') page: string | undefined,
    @Query('limit') limit: string | undefined,
    @Query('sort') sort: string | undefined,
    @Query('minPrice') minPrice: string | undefined,
    @Query('maxPrice') maxPrice: string | undefined,
  ) {
    const subIds = (
      Array.isArray(subcategoryIds)
        ? subcategoryIds
        : subcategoryIds
          ? [subcategoryIds]
          : []
    )
      .map(Number)
      .filter(Boolean);
    const pagination: PaginationDto = {
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
      sort: (sort as PaginationDto['sort']) ?? 'newest',
    };
    return this.productService.findByStoreCards(
      +storeId,
      pagination,
      subIds,
      minPrice !== undefined ? Number(minPrice) : undefined,
      maxPrice !== undefined ? Number(maxPrice) : undefined,
    );
  }

  @Get('by-store/:storeId/featured')
  @Public()
  @ApiOperation({
    summary: 'Get lean product cards for a hand-picked set of ids',
    description:
      'Returns cards (with sale pricing) for the given ids, scoped to the store. Used by the Featured products storefront section.',
  })
  @ApiParam({ name: 'storeId', type: Number, description: 'Store ID' })
  findStoreFeatured(
    @Param('storeId') storeId: string,
    @Query('ids') ids: string | string[] | undefined,
  ) {
    const idList = (Array.isArray(ids) ? ids : ids ? ids.split(',') : [])
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 12);
    return this.productService.findStoreCardsByIds(+storeId, idList);
  }

  @Get('by-store/:storeId')
  @Public()
  @ApiOperation({
    summary: 'Get products by store',
    description: 'Returns paginated products belonging to the given store',
  })
  @ApiParam({ name: 'storeId', type: Number, description: 'Store ID' })
  findByStore(
    @Param('storeId') storeId: string,
    @Query('subcategoryIds') subcategoryIds: string | string[] | undefined,
    @Query('page') page: string | undefined,
    @Query('limit') limit: string | undefined,
    @Query('sort') sort: string | undefined,
  ) {
    const subIds = (
      Array.isArray(subcategoryIds)
        ? subcategoryIds
        : subcategoryIds
          ? [subcategoryIds]
          : []
    )
      .map(Number)
      .filter(Boolean);
    const pagination: PaginationDto = {
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
      sort: (sort as PaginationDto['sort']) ?? 'newest',
    };
    return this.productService.findByStore(+storeId, pagination, subIds);
  }

  @Get('store-categories/:storeId')
  @Public()
  @ApiOperation({
    summary: 'Get categories used by a store',
    description:
      'Returns all categories and their subcategories that have products in the given store',
  })
  @ApiParam({ name: 'storeId', type: Number, description: 'Store ID' })
  findStoreCategories(@Param('storeId') storeId: string) {
    return this.productService.findStoreCategories(+storeId);
  }

  @Get('search')
  @Public()
  @ApiOperation({
    summary: 'Search products by name',
    description:
      'Returns up to `limit` lean product results whose name contains the query string',
  })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Max results (default 5)',
  })
  searchProducts(@Query('q') q: string, @Query('limit') limit?: string) {
    return this.productService.search(q ?? '', limit ? +limit : 5);
  }

  @Get('recommended')
  @Public()
  @ApiOperation({
    summary: 'Get recommended products',
    description:
      'Returns tag-based recommendations from order history; falls back to best sellers for guests or new users',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Max results (default 8)',
  })
  getRecommended(
    @Query('limit') limit: string | undefined,
    @CurrentUser() user?: { id: string; role: string },
  ) {
    return this.productService.getRecommended(user?.id, limit ? +limit : 8);
  }

  @Get(':id/suggestions')
  @Public()
  @ApiOperation({
    summary: 'Get better-deal and alternative suggestions for a product',
    description:
      'Returns a cheaper same-item "better deal" (or null) plus substitute alternatives for the given product',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  getSuggestions(@Param('id') id: string) {
    return this.productService.getSuggestions(+id);
  }

  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Get a product by ID',
    description: 'Returns a single product with all relations',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  findOne(@Param('id') id: string) {
    return this.productService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a product',
    description: 'Updates a product and optionally replaces its tags',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.productService.update(+id, updateProductDto, user);
  }

  @Patch(':id/sale')
  @ApiOperation({
    summary: 'Set or clear a product sale',
    description:
      'Enables or disables a percentage sale on a single product. Restricted to the owning seller or an administrator.',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  setSale(
    @Param('id') id: string,
    @Body() dto: UpdateProductSaleDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.productService.setSale(+id, dto, user);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a product',
    description: 'Deletes a product by ID',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.productService.remove(+id, user);
  }

  @Patch(':id/ban')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Ban a product (Admin only)' })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  ban(@Param('id') id: string) {
    return this.productService.setBanned(+id, true);
  }

  @Patch(':id/unban')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Unban a product (Admin only)' })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  unban(@Param('id') id: string) {
    return this.productService.setBanned(+id, false);
  }

  @Patch(':id/verify')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Approve or reject a product (Admin only)' })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  verify(@Param('id') id: string, @Body() dto: VerifyProductDto) {
    return this.productService.verify(+id, dto, true);
  }

  @Patch(':id/ai-review')
  // Authenticated by API key (n8n), not a user session, so the global
  // AuthGuard is skipped and ApiKeyGuard enforces access instead.
  @Public()
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'Record AI pre-screening result for a product' })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  aiReview(@Param('id') id: string, @Body() dto: AiReviewDto) {
    return this.productService.aiReview(+id, dto);
  }

  @Post(':id/image')
  @ApiOperation({
    summary: 'Upload a product image',
    description:
      'Uploads an image, saves it locally, creates a ProductImage record and sets it as thumbnail',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor(
      'file',
      multerStorage(`${process.env.UPLOAD_DIR ?? './uploads'}/products`),
    ),
  )
  uploadImage(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.productService.uploadImage(+id, file, user);
  }

  @Post(':id/submit-verification')
  @ApiOperation({
    summary: 'Submit a product for AI verification',
    description:
      'Fires the AI verification webhook. Call this after all images have been uploaded so the screening sees the images.',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product ID' })
  submitForVerification(@Param('id') id: string) {
    return this.productService.submitForVerification(+id);
  }
}
