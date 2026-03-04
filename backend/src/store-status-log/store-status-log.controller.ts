import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { StoreStatusLogService } from './store-status-log.service';
import { CreateStoreStatusLogDto } from './dto/create-store-status-log.dto';
import { UpdateStoreStatusLogDto } from './dto/update-store-status-log.dto';

@ApiTags('Store Status Logs')
@Controller('store-status-log')
export class StoreStatusLogController {
  constructor(private readonly storeStatusLogService: StoreStatusLogService) {}

  @Post()
  @ApiOperation({ summary: 'Create a store status log entry' })
  create(@Body() createStoreStatusLogDto: CreateStoreStatusLogDto) {
    return this.storeStatusLogService.create(createStoreStatusLogDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all store status logs' })
  findAll() {
    return this.storeStatusLogService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a store status log by ID' })
  @ApiParam({ name: 'id', type: Number })
  findOne(@Param('id') id: string) {
    return this.storeStatusLogService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a store status log' })
  @ApiParam({ name: 'id', type: Number })
  update(
    @Param('id') id: string,
    @Body() updateStoreStatusLogDto: UpdateStoreStatusLogDto,
  ) {
    return this.storeStatusLogService.update(+id, updateStoreStatusLogDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a store status log' })
  @ApiParam({ name: 'id', type: Number })
  remove(@Param('id') id: string) {
    return this.storeStatusLogService.remove(+id);
  }
}
