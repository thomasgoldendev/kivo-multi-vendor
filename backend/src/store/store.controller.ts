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
import { StoreService } from './store.service';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { ChangeStoreStatusDto } from './dto/change-store-status.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';

@ApiTags('Stores')
@Controller('store')
export class StoreController {
  constructor(private readonly storeService: StoreService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new store' })
  create(@Body() createStoreDto: CreateStoreDto) {
    return this.storeService.create(createStoreDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all stores' })
  findAll(@Query() pagination: PaginationDto) {
    return this.storeService.findAllPaginated(pagination);
  }

  @Get('store-names')
  @ApiOperation({
    summary: 'Get all store names',
    description: 'Returns a list of all store names',
  })
  findAllNames() {
    return this.storeService.findAllNames();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a store by ID' })
  @ApiParam({ name: 'id', type: Number })
  findOne(@Param('id') id: string) {
    return this.storeService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a store' })
  @ApiParam({ name: 'id', type: Number })
  update(@Param('id') id: string, @Body() updateStoreDto: UpdateStoreDto) {
    return this.storeService.update(+id, updateStoreDto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change store status' })
  @ApiParam({ name: 'id', type: Number })
  changeStatus(
    @Param('id') id: string,
    @Body() changeStoreStatusDto: ChangeStoreStatusDto,
  ) {
    return this.storeService.changeStatus(+id, changeStoreStatusDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a store' })
  @ApiParam({ name: 'id', type: Number })
  remove(@Param('id') id: string) {
    return this.storeService.remove(+id);
  }
}
