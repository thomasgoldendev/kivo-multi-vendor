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
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { CurrentUser } from 'src/auth/current-user.decorator';
import { Roles } from 'src/auth/roles.decorator';

@ApiTags('Orders')
@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new order' })
  create(
    @Body() createOrderDto: CreateOrderDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.orderService.create(createOrderDto, user);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get all orders (paginated, Admin only)' })
  findAll(@Query() pagination: PaginationDto) {
    return this.orderService.findAllPaginated(pagination);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get orders for the current authenticated user' })
  findMy(
    @Query() pagination: PaginationDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.orderService.findMyOrders(user.id, pagination);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get orders for dashboard (scoped to seller)' })
  findAllDashboard(
    @Query() pagination: PaginationDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const userId = user.role === 'SELLER' ? user.id : undefined;
    return this.orderService.findAllPaginated(pagination, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order by ID' })
  @ApiParam({ name: 'id', type: Number })
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.orderService.findOneForUser(+id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an order' })
  @ApiParam({ name: 'id', type: Number })
  update(
    @Param('id') id: string,
    @Body() updateOrderDto: UpdateOrderDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.orderService.update(+id, updateOrderDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an order' })
  @ApiParam({ name: 'id', type: Number })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.orderService.remove(+id, user);
  }
}
