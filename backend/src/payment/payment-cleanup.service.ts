import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PaymentService } from './payment.service';

/**
 * Drives {@link PaymentService.reconcileStaleCheckouts} on a fixed schedule so
 * abandoned checkouts release their reserved stock and any lost webhook is
 * recovered without manual intervention.
 *
 * The scheduling concern is kept out of PaymentService deliberately: the
 * payment logic stays free of cron wiring and remains trivial to unit-test, and
 * the cron entry point swallows errors so a single failed sweep never stops the
 * timer from firing again.
 */
@Injectable()
export class PaymentCleanupService {
  private readonly logger = new Logger(PaymentCleanupService.name);

  constructor(private readonly paymentService: PaymentService) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async handleCron(): Promise<void> {
    try {
      await this.paymentService.reconcileStaleCheckouts();
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'unknown error';
      this.logger.warn(`Stale-checkout reconciliation failed: ${reason}`);
    }
  }
}
