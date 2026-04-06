import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Order } from 'src/generated/prisma/client';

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
