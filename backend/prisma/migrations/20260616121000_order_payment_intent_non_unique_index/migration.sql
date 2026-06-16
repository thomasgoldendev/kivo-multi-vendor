-- One PaymentIntent can cover several orders (a multi-store cart), so the
-- intent id must not be unique. Replace the unique constraint with a plain
-- lookup index.

-- DropIndex
DROP INDEX `Order_stripePaymentIntentId_key` ON `Order`;

-- CreateIndex
CREATE INDEX `Order_stripePaymentIntentId_idx` ON `Order`(`stripePaymentIntentId`);
