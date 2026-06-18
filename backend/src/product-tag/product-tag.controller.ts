import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { ProductTagService } from './product-tag.service';
import { CreateProductTagDto } from './dto/create-product-tag.dto';
import { UpdateProductTagDto } from './dto/update-product-tag.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Public } from 'src/auth/public.decorator';
import { Roles } from 'src/auth/roles.decorator';

@ApiTags('Product Tags')
@Controller('product-tag')
export class ProductTagController {
  constructor(private readonly productTagService: ProductTagService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Create a new product tag',
    description: 'Creates a unique product tag',
  })
  create(@Body() createProductTagDto: CreateProductTagDto) {
    return this.productTagService.create(createProductTagDto);
  }

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all product tags',
    description: 'Returns paginated product tags',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.productTagService.findAllPaginated(pagination);
  }

  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Get a product tag by ID',
    description: 'Returns a single product tag',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product Tag ID' })
  findOne(@Param('id') id: string) {
    return this.productTagService.findOne(+id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Update a product tag',
    description: 'Updates a product tag by ID',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product Tag ID' })
  update(
    @Param('id') id: string,
    @Body() updateProductTagDto: UpdateProductTagDto,
  ) {
    return this.productTagService.update(+id, updateProductTagDto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Delete a product tag',
    description: 'Deletes a product tag by ID',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Product Tag ID' })
  remove(@Param('id') id: string) {
    return this.productTagService.remove(+id);
  }
}
