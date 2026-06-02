import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Order } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';
import { sendEmail } from 'src/auth/mailer';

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
    const where: Record<string, unknown> = {};
    if (search) {
      where['OR'] = [
        { user: { name: { contains: search } } },
        { store: { name: { contains: search } } },
      ];
    }
    if (userId) {
      where['store'] = {
        ...((where['store'] as Record<string, unknown>) ?? {}),
        userId,
      };
    }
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

  async findMyOrders(
    userId: string,
    { page = 1, limit = 5 }: PaginationDto,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where = { userId };
    const [data, total] = await Promise.all([
      this.prismaService.order.findMany({
        where,
        include: {
          orderItems: { include: { product: true } },
          store: { select: { id: true, slug: true, name: true } },
        },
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
      include: {
        orderItems: { include: { product: { include: { store: true } } } },
        user: true,
        store: true,
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  /** Order shape after `findOne` — includes the customer and owning store. */
  private storeOwnerId(order: Order): string | undefined {
    return (order as Order & { store?: { userId: string } }).store?.userId;
  }

  private customerId(order: Order): string | undefined {
    return (order as Order & { userId?: string }).userId;
  }

  /**
   * Fetches an order only if the requester is allowed to see it: admins, the
   * customer who placed it, or the owner of the store it belongs to.
   */
  async findOneForUser(
    id: number,
    user: { id: string; role: string },
  ): Promise<Order> {
    const order = await this.findOne(id);
    if (
      user.role !== 'ADMIN' &&
      this.storeOwnerId(order) !== user.id &&
      this.customerId(order) !== user.id
    ) {
      throw new ForbiddenException(
        'You do not have permission to view this order',
      );
    }
    return order;
  }

  /** Admins and the owning store's seller may manage (update/delete) an order. */
  private assertCanManage(
    order: Order,
    user: { id: string; role: string },
  ): void {
    if (user.role === 'ADMIN') return;
    if (this.storeOwnerId(order) !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to modify this order',
      );
    }
  }

  async update(
    id: number,
    updateOrderDto: UpdateOrderDto,
    user: { id: string; role: string },
  ): Promise<Order> {
    const existing = await this.findOne(id);
    this.assertCanManage(existing, user);

    const updated = await this.prismaService.order.update({
      where: { id },
      data: updateOrderDto,
      include: {
        orderItems: { include: { product: true } },
        user: true,
        store: true,
      },
    });

    // Send email notification when status changes
    if (
      updateOrderDto.status &&
      updateOrderDto.status !==
        (existing as unknown as Record<string, unknown>)['status'] &&
      (updated as unknown as Record<string, Record<string, string> | null>)[
        'user'
      ] !== null
    ) {
      const user = (
        updated as unknown as Record<string, Record<string, string>>
      )['user'];
      const store = (
        updated as unknown as Record<string, Record<string, string> | null>
      )['store'];
      const status = updateOrderDto.status;

      this.sendOrderStatusEmail(
        user['email'],
        user['name'] ?? 'Customer',
        id,
        status,
        store?.['name'] ?? 'Unknown Store',
      ).catch((err) =>
        console.error(
          `[order] Failed to send status email for order #${id}:`,
          err,
        ),
      );
    }

    return updated;
  }

  private async sendOrderStatusEmail(
    to: string,
    customerName: string,
    orderId: number,
    status: string,
    storeName: string,
  ) {
    const statusMessages: Record<string, string> = {
      CONFIRMED: 'Your order has been confirmed and is being prepared.',
      PROCESSING: 'Your order is now being processed.',
      SHIPPED: 'Great news! Your order has been shipped and is on its way.',
      DELIVERED: 'Your order has been delivered. Enjoy your purchase!',
      CANCELLED: 'Your order has been cancelled.',
      REFUNDED:
        'Your order has been refunded. The amount will be returned shortly.',
    };

    const message =
      statusMessages[status] ??
      `Your order status has been updated to ${status}.`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #333;">Order #${orderId} — Status Update</h2>
        <p>Hi ${customerName},</p>
        <p>${message}</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr>
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Order</td>
            <td style="padding: 8px; border: 1px solid #ddd;">#${orderId}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Store</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${storeName}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Status</td>
            <td style="padding: 8px; border: 1px solid #ddd;">
              <strong style="color: ${status === 'DELIVERED' ? '#10b981' : status === 'CANCELLED' || status === 'REFUNDED' ? '#ef4444' : '#6366f1'};">
                ${status}
              </strong>
            </td>
          </tr>
        </table>
        <p style="color: #666; font-size: 13px;">Thank you for shopping with Cheebo!</p>
      </div>
    `;

    await sendEmail({
      to,
      subject: `Cheebo — Order #${orderId} is now ${status}`,
      html,
    });
  }

  async remove(
    id: number,
    user: { id: string; role: string },
  ): Promise<Order> {
    const existing = await this.findOne(id);
    this.assertCanManage(existing, user);

    return this.prismaService.$transaction(async (tx) => {
      await tx.orderItems.deleteMany({ where: { orderId: id } });
      return tx.order.delete({ where: { id } });
    });
  }
}
