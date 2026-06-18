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
import { SubCategoryService } from './sub-category.service';
import { CreateSubCategoryDto } from './dto/create-sub-category.dto';
import { UpdateSubCategoryDto } from './dto/update-sub-category.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Public } from 'src/auth/public.decorator';
import { Roles } from 'src/auth/roles.decorator';

@ApiTags('Subcategories')
@Controller('sub-category')
export class SubCategoryController {
  constructor(private readonly subCategoryService: SubCategoryService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Create a new subcategory',
    description:
      'Creates a subcategory under a category with optional products',
  })
  create(@Body() createSubCategoryDto: CreateSubCategoryDto) {
    return this.subCategoryService.create(createSubCategoryDto);
  }

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all subcategories',
    description: 'Returns paginated subcategories',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.subCategoryService.findAllPaginated(pagination);
  }

  @Get('subcategory-names')
  @Public()
  @ApiOperation({
    summary: 'Get all subcategory names',
    description: 'Returns a list of all subcategory names',
  })
  findAllNames() {
    return this.subCategoryService.findAllNames();
  }

  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Get a subcategory by ID',
    description: 'Returns a single subcategory with its category and products',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Subcategory ID' })
  findOne(@Param('id') id: string) {
    return this.subCategoryService.findOne(+id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Update a subcategory',
    description: 'Updates a subcategory and optionally adds new products',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Subcategory ID' })
  update(
    @Param('id') id: string,
    @Body() updateSubCategoryDto: UpdateSubCategoryDto,
  ) {
    return this.subCategoryService.update(+id, updateSubCategoryDto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Delete a subcategory',
    description: 'Deletes a subcategory by ID',
  })
  @ApiParam({ name: 'id', type: Number, description: 'Subcategory ID' })
  remove(@Param('id') id: string) {
    return this.subCategoryService.remove(+id);
  }
}
