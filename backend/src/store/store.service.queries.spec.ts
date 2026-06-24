/**
 * Coverage for StoreService query methods and the remaining mutations not
 * exercised by store.service.spec.ts (slug/create/updateSale live there).
 */
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { StoreService } from './store.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { PRESETS } from '../common/customization/presets';
import { findViolation } from '../common/customization/limits';
import { upgradeCustomization } from '../common/customization/upgrade';
import type { StoreCustomization } from '../common/customization/customization.types';

interface PrismaMock {
  store: {
    findFirst: jest.Mock;
    findUnique: jest.Mock;
    findMany: jest.Mock;
    count: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  user: { findUnique: jest.Mock };
  storeStatusLog: { create: jest.Mock; deleteMany: jest.Mock };
  product: { findMany: jest.Mock; deleteMany: jest.Mock };
  order: { deleteMany: jest.Mock };
  orderItems: { deleteMany: jest.Mock };
  $transaction: jest.Mock;
}

describe('StoreService (queries & mutations)', () => {
  let service: StoreService;
  let prisma: PrismaMock;
  const notify = {
    notifyAdmins: jest.fn().mockResolvedValue(undefined),
    notifyUser: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    prisma = {
      store: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      user: { findUnique: jest.fn() },
      storeStatusLog: { create: jest.fn(), deleteMany: jest.fn() },
      product: { findMany: jest.fn(), deleteMany: jest.fn() },
      order: { deleteMany: jest.fn() },
      orderItems: { deleteMany: jest.fn() },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation((cb: (tx: PrismaMock) => unknown) =>
      cb(prisma),
    );
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        StoreService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationService, useValue: notify },
      ],
    }).compile();
    service = moduleRef.get<StoreService>(StoreService);
    notify.notifyAdmins.mockClear();
    notify.notifyUser.mockClear();
  });

  describe('findAllNames', () => {
    it('scopes to active stores for a seller', async () => {
      prisma.store.findMany.mockResolvedValue([]);
      await service.findAllNames('seller-1');
      expect(prisma.store.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'seller-1', currentStatus: 'ACTIVE' },
        }),
      );
    });

    it('returns all stores (no scope) for admins', async () => {
      prisma.store.findMany.mockResolvedValue([]);
      await service.findAllNames();
      expect(prisma.store.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );
    });
  });

  describe('search', () => {
    it('only returns ACTIVE stores and applies the search term', async () => {
      prisma.store.findMany.mockResolvedValue([]);
      prisma.store.count.mockResolvedValue(0);
      await service.search({ page: 1, limit: 10, search: 'pets' });
      expect(prisma.store.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { currentStatus: 'ACTIVE', name: { contains: 'pets' } },
        }),
      );
    });
  });

  describe('findAllPaginated', () => {
    it('applies a status filter when given', async () => {
      prisma.store.findMany.mockResolvedValue([]);
      prisma.store.count.mockResolvedValue(0);
      await service.findAllPaginated(
        { page: 1, limit: 10 },
        undefined,
        false,
        'PENDING' as never,
      );
      expect(prisma.store.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { currentStatus: 'PENDING' } }),
      );
    });

    it('restricts to ACTIVE when onlyActive is set and no status filter', async () => {
      prisma.store.findMany.mockResolvedValue([]);
      prisma.store.count.mockResolvedValue(0);
      await service.findAllPaginated({ page: 1, limit: 10 }, undefined, true);
      expect(prisma.store.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { currentStatus: 'ACTIVE' } }),
      );
    });
  });

  describe('lookups throw NotFound when missing', () => {
    beforeEach(() => prisma.store.findUnique.mockResolvedValue(null));

    it('findOne', async () => {
      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });
    it('findPageData', async () => {
      await expect(service.findPageData(1)).rejects.toThrow(NotFoundException);
    });
    it('findPageDataBySlug', async () => {
      await expect(service.findPageDataBySlug('x')).rejects.toThrow(
        NotFoundException,
      );
    });
    it('findBySlug', async () => {
      await expect(service.findBySlug('x')).rejects.toThrow(NotFoundException);
    });
    it('getCustomizationBySlug', async () => {
      await expect(service.getCustomizationBySlug('x')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('regenerates the slug when the name changes', async () => {
      prisma.store.findUnique.mockResolvedValue({
        id: 1,
        userId: 'u1',
        name: 'Old Name',
      });
      prisma.store.findFirst.mockResolvedValue(null); // slug is free
      prisma.store.update.mockResolvedValue({ id: 1 });
      await service.update(1, { name: 'New Name' }, true);
      expect(prisma.store.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ slug: 'new-name' }) as object,
        }),
      );
    });
  });

  describe('updateCustomization', () => {
    it('forbids a seller who does not own the store', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      await expect(
        service.updateCustomization(1, {} as never, {
          id: 'intruder',
          role: 'SELLER',
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.store.update).not.toHaveBeenCalled();
    });

    it('lets an admin save without premium checks', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      prisma.store.update.mockResolvedValue({});
      const res = await service.updateCustomization(1, {} as never, {
        id: 'admin',
        role: 'ADMIN',
      });
      expect(res).toEqual({ ok: true });
    });
  });

  describe('remove', () => {
    it('forbids a non-owner seller', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      await expect(
        service.remove(1, { id: 'intruder', role: 'SELLER' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('cascades deletes inside a transaction for the owner', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      prisma.product.findMany.mockResolvedValue([{ id: 10 }]);
      const res = await service.remove(1, { id: 'owner', role: 'SELLER' });
      expect(res).toEqual({ ok: true });
      expect(prisma.orderItems.deleteMany).toHaveBeenCalledWith({
        where: { productId: { in: [10] } },
      });
      expect(prisma.store.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  describe('uploadLogo / uploadThumbnail / uploadBanner', () => {
    const file = { filename: 'img.png' } as Express.Multer.File;

    it('logo: forbids non-owner', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      await expect(
        service.uploadLogo(1, file, { id: 'x', role: 'SELLER' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('banner: returns a URL without mutating the store row', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      const res = await service.uploadBanner(1, file, {
        id: 'owner',
        role: 'SELLER',
      });
      expect(res).toEqual({ url: '/uploads/stores/img.png' });
      expect(prisma.store.update).not.toHaveBeenCalled();
    });

    it('thumbnail: writes the uploaded URL for the owner', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      prisma.store.update.mockResolvedValue({ id: 1 });
      await service.uploadThumbnail(1, file, { id: 'owner', role: 'SELLER' });
      expect(prisma.store.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { thumbnailUrl: '/uploads/stores/img.png' },
        }),
      );
    });
  });

  describe('changeStatus', () => {
    it('notifies the owner with the approved message on ACTIVE', async () => {
      prisma.store.findUnique.mockResolvedValue({
        id: 1,
        userId: 'owner',
        name: 'Shop',
        statusLogs: [],
      });
      prisma.store.update.mockResolvedValue({});
      prisma.storeStatusLog.create.mockResolvedValue({});
      await service.changeStatus(
        1,
        { status: 'ACTIVE' as never, title: 'Approved' },
        true,
      );
      expect(notify.notifyUser).toHaveBeenCalledWith(
        'owner',
        expect.any(String),
        'Store approved',
        expect.stringContaining('approved'),
        { storeId: 1 },
      );
    });
  });

  describe('submitForVerification', () => {
    const realFetch = global.fetch;
    afterEach(() => {
      global.fetch = realFetch;
      delete process.env.N8N_VERIFY_WEBHOOK_URL;
    });

    it('throws NotFound for a missing store', async () => {
      prisma.store.findUnique.mockResolvedValue(null);
      await expect(service.submitForVerification(1)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('fires the webhook when configured', async () => {
      prisma.store.findUnique.mockResolvedValue({
        id: 1,
        name: 'Shop',
        description: 'd',
        logoUrl: '/l.png',
        thumbnailUrl: null,
      });
      process.env.N8N_VERIFY_WEBHOOK_URL = 'http://hook';
      const fetchMock = jest.fn().mockResolvedValue({ ok: true });
      global.fetch = fetchMock as unknown as typeof fetch;
      const res = await service.submitForVerification(1);
      expect(res).toEqual({ ok: true });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('aiRedesign', () => {
    const realFetch = global.fetch;
    afterEach(() => {
      global.fetch = realFetch;
      delete process.env.N8N_REDESIGN_WEBHOOK_URL;
    });

    it('forbids a non-owner', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      await expect(
        service.aiRedesign(1, { prompt: 'x' } as never, {
          id: 'intruder',
          role: 'SELLER',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws when the redesign service is not configured', async () => {
      prisma.store.findUnique.mockResolvedValue({ id: 1, userId: 'owner' });
      await expect(
        service.aiRedesign(1, { prompt: 'x' } as never, {
          id: 'owner',
          role: 'SELLER',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    const mockAi = (json: unknown) => {
      process.env.N8N_REDESIGN_WEBHOOK_URL = 'http://hook';
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(json),
      }) as unknown as typeof fetch;
    };

    // A valid v2 design the AI might emit, with a premium-styled hero.
    const aiDesignWithPremiumHero = (): StoreCustomization => {
      const d = JSON.parse(
        JSON.stringify(PRESETS.DEFAULT),
      ) as StoreCustomization;
      d.sections.push({
        id: 'hero-ai',
        type: 'hero',
        enabled: true,
        config: {
          heading: 'Bold new look',
          subheading: 'Curated for you',
          imageUrl: null,
          ctaLabel: 'Shop',
          ctaHref: '#products',
          layout: 'split',
          overlay: 'gradient',
          headingFont: 'playfair',
          headingColor: '#222222',
          animation: 'fade',
        },
      });
      return d;
    };

    it('rejects malformed / out-of-union AI output with a clear error', async () => {
      prisma.store.findUnique.mockResolvedValue({
        id: 1,
        userId: 'owner',
        name: 'Shop',
        description: 'd',
        customization: PRESETS.DEFAULT,
      });
      mockAi({ banner: {}, footer: {} }); // upgrades to an invalid v2 shape
      await expect(
        service.aiRedesign(1, { prompt: 'x' } as never, {
          id: 'owner',
          role: 'SELLER',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('returns the styled v2 design unchanged for a premium owner', async () => {
      prisma.store.findUnique.mockResolvedValue({
        id: 1,
        userId: 'owner',
        name: 'Shop',
        description: 'd',
        customization: PRESETS.DEFAULT,
      });
      prisma.user.findUnique.mockResolvedValue({
        isPremium: true,
        premiumExpiresAt: null,
      });
      mockAi(aiDesignWithPremiumHero());
      const design = await service.aiRedesign(1, { prompt: 'x' } as never, {
        id: 'owner',
        role: 'SELLER',
      });
      const hero = design.sections.find((s) => s.type === 'hero');
      expect(hero?.type === 'hero' && hero.config.layout).toBe('split');
      expect(hero?.type === 'hero' && hero.config.animation).toBe('fade');
    });

    it('clamps to a savable free-tier design for a non-premium owner', async () => {
      prisma.store.findUnique.mockResolvedValue({
        id: 1,
        userId: 'owner',
        name: 'Shop',
        description: 'd',
        customization: PRESETS.DEFAULT,
      });
      prisma.user.findUnique.mockResolvedValue({
        isPremium: false,
        premiumExpiresAt: null,
      });
      mockAi(aiDesignWithPremiumHero());
      const design = await service.aiRedesign(1, { prompt: 'x' } as never, {
        id: 'owner',
        role: 'SELLER',
      });
      const hero = design.sections.find((s) => s.type === 'hero');
      // Premium hero styling is clamped to free-tier values...
      expect(hero?.type === 'hero' && hero.config.layout).toBe('centered');
      expect(hero?.type === 'hero' && hero.config.animation).toBe('none');
      // ...and the result is savable as a free account (no gating violation).
      const current = upgradeCustomization(PRESETS.DEFAULT);
      expect(findViolation(current, design)).toBeNull();
    });
  });

  describe('aiReview', () => {
    beforeEach(() => {
      prisma.store.findUnique.mockResolvedValue({
        id: 1,
        userId: 'owner',
        name: 'Shop',
        statusLogs: [],
      });
      prisma.store.update.mockResolvedValue({});
      prisma.storeStatusLog.create.mockResolvedValue({});
    });

    it('approves and records the AI note', async () => {
      const res = await service.aiReview(1, {
        decision: 'approved' as never,
        reason: 'looks good',
      });
      expect(res).toEqual({ ok: true });
      expect(prisma.store.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ aiReviewed: true }) as object,
        }),
      );
    });

    it('rejects on a non-approved decision', async () => {
      const res = await service.aiReview(1, {
        decision: 'rejected' as never,
        reason: 'bad',
      });
      expect(res).toEqual({ ok: true });
    });
  });
});
