import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { StoreStatusLogService } from './store-status-log.service';
import { CreateStoreStatusLogDto } from './dto/create-store-status-log.dto';
import { UpdateStoreStatusLogDto } from './dto/update-store-status-log.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { CurrentUser } from 'src/auth/current-user.decorator';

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
  findAll(@Query() pagination: PaginationDto) {
    return this.storeStatusLogService.findAllPaginated(pagination);
  }

  @Get('dashboard')
  @UseGuards(AuthGuard)
  @ApiOperation({
    summary: 'Get store status logs for dashboard (scoped to seller)',
  })
  findAllDashboard(
    @Query() pagination: PaginationDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const userId = user.role === 'SELLER' ? user.id : undefined;
    return this.storeStatusLogService.findAllPaginated(pagination, userId);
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
