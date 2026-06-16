import { CreateOrderDto } from 'src/order/dto/create-order.dto';

/**
 * Checkout payload. Identical to placing an order — a shipping address plus the
 * items to buy — but the resulting orders stay UNPAID until the PaymentIntent
 * this endpoint returns is confirmed. Extending {@link CreateOrderDto} keeps a
 * single source of truth for the shipping/items validation.
 */
export class CreateCheckoutDto extends CreateOrderDto {}
