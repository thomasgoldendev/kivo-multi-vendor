import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateOrderItemDto } from './dto/create-order-item.dto';
import { UpdateOrderItemDto } from './dto/update-order-item.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { OrderItems } from 'src/generated/prisma/client';

@Injectable()
export class OrderItemsService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createOrderItemDto: CreateOrderItemDto): Promise<OrderItems> {
    return this.prismaService.orderItems.create({
      data: createOrderItemDto,
      include: { order: true, product: true },
    });
  }

  findAll(): Promise<OrderItems[]> {
    return this.prismaService.orderItems.findMany({
      include: { order: true, product: true },
    });
  }

  async findOne(id: number): Promise<OrderItems> {
    const item = await this.prismaService.orderItems.findUnique({
      where: { id },
      include: { order: true, product: true },
    });

    if (!item) {
      throw new NotFoundException(`Order item with ID ${id} not found`);
    }

    return item;
  }

  async update(
    id: number,
    updateOrderItemDto: UpdateOrderItemDto,
  ): Promise<OrderItems> {
    await this.findOne(id);

    return this.prismaService.orderItems.update({
      where: { id },
      data: updateOrderItemDto,
      include: { order: true, product: true },
    });
  }

  async remove(id: number): Promise<OrderItems> {
    await this.findOne(id);

    return this.prismaService.orderItems.delete({
      where: { id },
    });
  }
}
