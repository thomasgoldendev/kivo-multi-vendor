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
  ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { StoreService } from './store.service';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { ChangeStoreStatusDto } from './dto/change-store-status.dto';
import { StoreQueryDto, StoreDashboardQueryDto } from './dto/store-query.dto';
import { StoreCustomizationDto } from 'src/common/customization/customization.dto';
import { AiRedesignDto } from './dto/ai-redesign.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { multerStorage } from 'src/common/multer/multer.config';
import { AuthGuard } from 'src/auth/auth.guard';
import { CurrentUser } from 'src/auth/current-user.decorator';
import { ApiKeyGuard } from 'src/common/guards/api-key.guard';
import { AiReviewDto } from 'src/common/dto/ai-review.dto';

@ApiTags('Stores')
@Controller('store')
export class StoreController {
  constructor(private readonly storeService: StoreService) {}

  @Post()
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Create a new store' })
  create(
    @Body() createStoreDto: CreateStoreDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.create(createStoreDto, user.role === 'ADMIN');
  }

  @Get()
  @ApiOperation({ summary: 'Get all stores (public - active only)' })
  findAll(@Query() query: StoreQueryDto) {
    return this.storeService.findAllPaginated(query, undefined, true);
  }

  @Get('dashboard')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Get stores for dashboard (scoped to seller)' })
  findAllDashboard(
    @Query() query: StoreDashboardQueryDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const userId = user.role === 'SELLER' ? user.id : undefined;
    return this.storeService.findAllPaginated(
      query,
      userId,
      false,
      query.status,
    );
  }

  @Get('search')
  @ApiOperation({ summary: 'Search stores (no status logs)' })
  search(@Query() query: StoreQueryDto) {
    return this.storeService.search(query);
  }

  @Get('store-names')
  @UseGuards(AuthGuard)
  @ApiOperation({
    summary: 'Get all store names',
    description: 'Returns a list of all store names',
  })
  findAllNames(@CurrentUser() user: { id: string; role: string }) {
    const userId = user.role === 'SELLER' ? user.id : undefined;
    return this.storeService.findAllNames(userId);
  }

  @Get('by-slug/:slug/page')
  @ApiOperation({ summary: 'Get lean store data for the store page by slug' })
  @ApiParam({ name: 'slug', type: String })
  findPageDataBySlug(@Param('slug') slug: string) {
    return this.storeService.findPageDataBySlug(slug);
  }

  @Get('by-slug/:slug/customization')
  @ApiOperation({ summary: 'Get the customization JSON for a store' })
  @ApiParam({ name: 'slug', type: String })
  getCustomizationBySlug(@Param('slug') slug: string) {
    return this.storeService.getCustomizationBySlug(slug);
  }

  @Patch(':id/sale')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Enable or update the store-wide sale' })
  @ApiParam({ name: 'id', type: Number })
  updateSale(
    @Param('id') id: string,
    @Body() dto: UpdateSaleDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.updateSale(+id, dto, user);
  }

  @Post(':id/ai-redesign')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Generate a full store redesign using AI' })
  @ApiParam({ name: 'id', type: Number })
  aiRedesign(
    @Param('id') id: string,
    @Body() dto: AiRedesignDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.aiRedesign(+id, dto, user);
  }

  @Patch(':id/customization')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Update the customization JSON of a store' })
  @ApiParam({ name: 'id', type: Number })
  updateCustomization(
    @Param('id') id: string,
    @Body() dto: StoreCustomizationDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.updateCustomization(+id, dto, user);
  }

  @Get('by-slug/:slug')
  @ApiOperation({ summary: 'Get a store by slug' })
  @ApiParam({ name: 'slug', type: String })
  findOneBySlug(@Param('slug') slug: string) {
    return this.storeService.findBySlug(slug);
  }

  @Get(':id/page')
  @ApiOperation({ summary: 'Get lean store data for the store page' })
  @ApiParam({ name: 'id', type: Number })
  findPageData(@Param('id') id: string) {
    return this.storeService.findPageData(+id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a store by ID' })
  @ApiParam({ name: 'id', type: Number })
  findOne(@Param('id') id: string) {
    return this.storeService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Update a store' })
  @ApiParam({ name: 'id', type: Number })
  update(
    @Param('id') id: string,
    @Body() updateStoreDto: UpdateStoreDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.update(+id, updateStoreDto, user.role === 'ADMIN');
  }

  @Patch(':id/status')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Change store status' })
  @ApiParam({ name: 'id', type: Number })
  changeStatus(
    @Param('id') id: string,
    @Body() changeStoreStatusDto: ChangeStoreStatusDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== 'ADMIN') throw new ForbiddenException();
    return this.storeService.changeStatus(+id, changeStoreStatusDto, true);
  }

  @Patch(':id/ai-review')
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'Record AI pre-screening result for a store' })
  @ApiParam({ name: 'id', type: Number })
  aiReview(@Param('id') id: string, @Body() dto: AiReviewDto) {
    return this.storeService.aiReview(+id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Delete a store' })
  @ApiParam({ name: 'id', type: Number })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.remove(+id, user);
  }

  @Post(':id/logo')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Upload a store logo' })
  @ApiParam({ name: 'id', type: Number })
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
      multerStorage(`${process.env.UPLOAD_DIR ?? './uploads'}/stores`),
    ),
  )
  uploadLogo(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.uploadLogo(+id, file, user);
  }

  @Post(':id/thumbnail')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Upload a store thumbnail (banner image)' })
  @ApiParam({ name: 'id', type: Number })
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
      multerStorage(`${process.env.UPLOAD_DIR ?? './uploads'}/stores`),
    ),
  )
  uploadThumbnail(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.uploadThumbnail(+id, file, user);
  }

  @Post(':id/banner')
  @UseGuards(AuthGuard)
  @ApiOperation({
    summary:
      'Upload a banner image for the storefront customization. Returns the URL only — the seller writes it into customization.banner.imageUrl on save.',
  })
  @ApiParam({ name: 'id', type: Number })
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
      multerStorage(`${process.env.UPLOAD_DIR ?? './uploads'}/stores`),
    ),
  )
  uploadBanner(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.storeService.uploadBanner(+id, file, user);
  }

  @Post(':id/submit-verification')
  @UseGuards(AuthGuard)
  @ApiOperation({
    summary: 'Submit a store for AI verification',
    description:
      'Fires the AI verification webhook. Call this after the logo/thumbnail have been uploaded so the screening sees the images.',
  })
  @ApiParam({ name: 'id', type: Number })
  submitForVerification(@Param('id') id: string) {
    return this.storeService.submitForVerification(+id);
  }
}
