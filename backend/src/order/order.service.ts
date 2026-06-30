import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderItemInputDto } from './dto/order-item-input.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { getPlatformName } from 'src/common/platform-name';
import { Order, Prisma } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';
import { computeUnitPrice } from 'src/common/pricing';
import { sendEmail } from 'src/auth/mailer';

/** A priced, stock-reserved order line plus the store it belongs to. */
interface PricedLine {
  productId: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  storeId: number;
}

@Injectable()
export class OrderService {
  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Places an order for the authenticated user. Pricing, the owning store, and
   * the total are all derived server-side; the client only supplies a shipping
   * address and the items it wants. Stock is validated and decremented inside a
   * single transaction so concurrent checkouts cannot oversell.
   */
  async create(
    createOrderDto: CreateOrderDto,
    user: { id: string },
  ): Promise<Order> {
    const { items, ...address } = createOrderDto;

    return this.prismaService.$transaction(async (tx) => {
      const lines = await this.reservePricedItems(tx, items);

      // An Order belongs to a single store, so the whole cart must too.
      const storeIds = [...new Set(lines.map((l) => l.storeId))];
      if (storeIds.length !== 1) {
        throw new BadRequestException(
          'All items in an order must belong to the same store',
        );
      }

      return tx.order.create({
        data: {
          ...address,
          userId: user.id,
          storeId: storeIds[0],
          totalAmount: this.sumSubtotals(lines),
          orderItems: { create: lines.map((l) => this.toOrderItemData(l)) },
        },
        include: { orderItems: true, user: true, store: true },
      });
    });
  }

  /**
   * Reserves stock and prices every line for a checkout, then creates one
   * PENDING order per store (an Order belongs to a single store). Used by the
   * payment flow: the returned orders stay UNPAID until a webhook confirms the
   * PaymentIntent, and `grandTotal` is the single amount that intent charges.
   *
   * Reserving and creating happen in one transaction so a multi-store cart can
   * never partially reserve stock.
   */
  async createPendingForCart(
    dto: CreateOrderDto,
    user: { id: string },
  ): Promise<{ orders: Order[]; grandTotal: number }> {
    const { items, ...address } = dto;

    return this.prismaService.$transaction(async (tx) => {
      const lines = await this.reservePricedItems(tx, items);

      const byStore = new Map<number, PricedLine[]>();
      for (const line of lines) {
        const group = byStore.get(line.storeId) ?? [];
        byStore.set(line.storeId, [...group, line]);
      }

      const orders: Order[] = [];
      let grandTotal = 0;
      for (const [storeId, group] of byStore) {
        const totalAmount = this.sumSubtotals(group);
        grandTotal += totalAmount;
        const order = await tx.order.create({
          data: {
            ...address,
            userId: user.id,
            storeId,
            totalAmount,
            orderItems: { create: group.map((l) => this.toOrderItemData(l)) },
          },
          include: { orderItems: true, user: true, store: true },
        });
        orders.push(order);
      }

      return { orders, grandTotal: Math.round(grandTotal * 100) / 100 };
    });
  }

  /**
   * Marks the given orders paid and confirmed. Scoped to orders still UNPAID so
   * a redelivered `payment_intent.succeeded` webhook is a no-op the second time.
   */
  async markPaid(orderIds: number[], paymentIntentId: string): Promise<void> {
    await this.prismaService.order.updateMany({
      where: { id: { in: orderIds }, paymentStatus: 'UNPAID' },
      data: {
        paymentStatus: 'PAID',
        status: 'CONFIRMED',
        paidAt: new Date(),
        stripePaymentIntentId: paymentIntentId,
      },
    });
  }

  /**
   * Cancels the given orders and returns their reserved stock. Scoped to orders
   * still UNPAID so a redelivered failure webhook cannot restock twice.
   */
  async markFailedAndRestock(orderIds: number[]): Promise<void> {
    await this.prismaService.$transaction(async (tx) => {
      const orders = await tx.order.findMany({
        where: { id: { in: orderIds }, paymentStatus: 'UNPAID' },
        include: { orderItems: true },
      });
      if (orders.length === 0) return;

      for (const order of orders) {
        for (const item of order.orderItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      await tx.order.updateMany({
        where: { id: { in: orders.map((o) => o.id) } },
        data: { paymentStatus: 'FAILED', status: 'CANCELLED' },
      });
    });
  }

  /**
   * Stamps the Stripe PaymentIntent id on freshly created orders without
   * touching their status. Called right after the intent is opened so a later
   * reconciliation sweep can match an abandoned UNPAID order back to its intent.
   */
  async setPaymentIntent(
    orderIds: number[],
    paymentIntentId: string,
  ): Promise<void> {
    if (orderIds.length === 0) return;
    await this.prismaService.order.updateMany({
      where: { id: { in: orderIds } },
      data: { stripePaymentIntentId: paymentIntentId },
    });
  }

  /**
   * Returns the still-UNPAID orders created before `olderThan`, projected to
   * just their id and intent id. These are checkouts that were never confirmed
   * (abandoned, or whose webhook was lost) and are candidates for reconciliation.
   */
  async findStaleUnpaid(
    olderThan: Date,
  ): Promise<{ id: number; stripePaymentIntentId: string | null }[]> {
    return this.prismaService.order.findMany({
      where: { paymentStatus: 'UNPAID', createdAt: { lt: olderThan } },
      select: { id: true, stripePaymentIntentId: true },
    });
  }

  /**
   * Validates every requested product, atomically decrements its stock, and
   * prices each line server-side (applying any active store sale). Throws if a
   * product is missing, unavailable, or out of stock — leaving the surrounding
   * transaction to roll back any earlier decrements.
   */
  private async reservePricedItems(
    tx: Prisma.TransactionClient,
    items: OrderItemInputDto[],
  ): Promise<PricedLine[]> {
    const productIds = [...new Set(items.map((i) => i.productId))];
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        displayPrice: true,
        status: true,
        isBanned: true,
        storeId: true,
        saleEnabled: true,
        saleDiscountPercent: true,
        saleEndsAt: true,
        store: {
          select: {
            saleEnabled: true,
            saleDiscountPercent: true,
            saleEndsAt: true,
          },
        },
      },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    // Every requested product must exist and be purchasable.
    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new NotFoundException(
          `Product with ID ${item.productId} not found`,
        );
      }
      if (product.isBanned || product.status !== 'AVAILABLE') {
        throw new BadRequestException(
          `Product ${item.productId} is not available for purchase`,
        );
      }
    }

    const now = new Date();
    const lines: PricedLine[] = [];
    for (const item of items) {
      const product = productMap.get(item.productId)!;

      // Conditional decrement: only succeeds while enough stock remains,
      // guarding against oversell under concurrent checkouts.
      const decremented = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (decremented.count !== 1) {
        throw new BadRequestException(
          `Insufficient stock for product ${item.productId}`,
        );
      }

      const unitPrice = computeUnitPrice(
        product.displayPrice,
        product,
        product.store,
        now,
      );
      const subtotal = Math.round(unitPrice * item.quantity * 100) / 100;
      lines.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice,
        subtotal,
        storeId: product.storeId,
      });
    }
    return lines;
  }

  /** Sum of line subtotals, rounded to two decimal places. */
  private sumSubtotals(lines: PricedLine[]): number {
    return (
      Math.round(lines.reduce((sum, l) => sum + l.subtotal, 0) * 100) / 100
    );
  }

  /** A priced line without the store grouping field, ready for `orderItems.create`. */
  private toOrderItemData(line: PricedLine) {
    return {
      productId: line.productId,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      subtotal: line.subtotal,
    };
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

    const platformName = await getPlatformName(this.prismaService);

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
        <p style="color: #666; font-size: 13px;">Thank you for shopping with ${platformName}!</p>
      </div>
    `;

    await sendEmail({
      to,
      subject: `${platformName} — Order #${orderId} is now ${status}`,
      html,
    });
  }

  async remove(id: number, user: { id: string; role: string }): Promise<Order> {
    const existing = await this.findOne(id);
    this.assertCanManage(existing, user);

    return this.prismaService.$transaction(async (tx) => {
      await tx.orderItems.deleteMany({ where: { orderId: id } });
      return tx.order.delete({ where: { id } });
    });
  }
}
