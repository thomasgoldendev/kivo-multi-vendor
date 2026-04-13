import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Order } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';

@Injectable()
export class OrderService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    return this.prismaService.order.create({
      data: createOrderDto,
      include: { orderItems: true, user: true, store: true },
    });
  }

  findAll(): Promise<Order[]> {
    return this.prismaService.order.findMany({
      include: { orderItems: true, user: true, store: true },
    });
  }

  async findAllPaginated(
    { page = 1, limit = 10, search }: PaginationDto,
    userId?: string,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (search) {
      where.OR = [
        { user: { name: { contains: search } } },
        { store: { name: { contains: search } } },
      ];
    }
    if (userId) where.store = { ...where.store, userId };
    const [data, total] = await Promise.all([
      this.prismaService.order.findMany({
        where,
        include: { orderItems: true, user: true, store: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.order.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number): Promise<Order> {
    const order = await this.prismaService.order.findUnique({
      where: { id },
      include: { orderItems: true, user: true, store: true },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async update(id: number, updateOrderDto: UpdateOrderDto): Promise<Order> {
    await this.findOne(id);

    return this.prismaService.order.update({
      where: { id },
      data: updateOrderDto,
      include: { orderItems: true, user: true, store: true },
    });
  }

  async remove(id: number): Promise<Order> {
    await this.findOne(id);

    return this.prismaService.$transaction(async (tx) => {
      await tx.orderItems.deleteMany({ where: { orderId: id } });
      return tx.order.delete({ where: { id } });
    });
  }
}
