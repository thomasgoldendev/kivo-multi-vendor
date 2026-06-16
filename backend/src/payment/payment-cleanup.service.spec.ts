import { Test, TestingModule } from '@nestjs/testing';
import { PaymentCleanupService } from './payment-cleanup.service';
import { PaymentService } from './payment.service';

describe('PaymentCleanupService', () => {
  let service: PaymentCleanupService;
  let reconcileStaleCheckouts: jest.Mock;

  beforeEach(async () => {
    reconcileStaleCheckouts = jest.fn().mockResolvedValue(undefined);

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentCleanupService,
        { provide: PaymentService, useValue: { reconcileStaleCheckouts } },
      ],
    }).compile();
    service = moduleRef.get<PaymentCleanupService>(PaymentCleanupService);
  });

  it('delegates the scheduled run to PaymentService.reconcileStaleCheckouts', async () => {
    await service.handleCron();

    expect(reconcileStaleCheckouts).toHaveBeenCalledTimes(1);
  });

  it('swallows reconciliation errors so the cron keeps firing', async () => {
    reconcileStaleCheckouts.mockRejectedValueOnce(new Error('boom'));

    await expect(service.handleCron()).resolves.toBeUndefined();
  });
});
