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
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Public } from 'src/auth/public.decorator';
import { Roles } from 'src/auth/roles.decorator';

@ApiTags('Categories')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Create a new category',
    description: 'Creates a new category with optional subcategories',
  })
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoryService.create(createCategoryDto);
  }

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all categories',
    description: 'Returns paginated categories',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.categoryService.findAllPaginated(pagination);
  }

  @Get('category-names')
  @Public()
  @ApiOperation({
    summary: 'Get all category names',
    description: 'Returns a list of all category names',
  })
  findAllNames() {
    return this.categoryService.findAllNames();
  }

  // The first path is the correct spelling; the second is the original
  // misspelling, kept as a deprecated alias so existing clients don't break.
  @Get([
    'category-names-and-subcategories-names',
    'categoy-names-and-subcategories-names',
  ])
  @Public()
  @ApiOperation({
    summary: 'Get all category names and their subcategories names',
    description:
      'Returns a list of all category names and their subcategories names',
  })
  findAllNamesAndSubcategoriesNames() {
    return this.categoryService.findAllNamesAndSubcategoriesNames();
  }

  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Get a category by ID',
    description: 'Returns a single category with its subcategories',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Category ID' })
  findOne(@Param('id') id: string) {
    return this.categoryService.findOne(+id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Update a category',
    description: 'Updates a category and optionally adds new subcategories',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Category ID' })
  update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoryService.update(+id, updateCategoryDto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Delete a category',
    description: 'Deletes a category by ID',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Category ID' })
  remove(@Param('id') id: string) {
    return this.categoryService.remove(+id);
  }
}
