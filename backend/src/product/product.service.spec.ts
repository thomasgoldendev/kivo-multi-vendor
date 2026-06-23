import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';

/**
 * Unit tests for the read-path sale logic. The Prisma client is replaced with
 * an in-memory mock so we exercise the formula and the sale-active rules
 * (saleEnabled, saleDiscountPercent > 0, saleEndsAt unset or in the future)
 * without touching MariaDB.
 */
describe('ProductService — sale price application', () => {
  let service: ProductService;
  let storeFindMany: jest.Mock;
  let productFindMany: jest.Mock;

  beforeEach(async () => {
    storeFindMany = jest.fn();
    productFindMany = jest.fn();

    const prismaMock = {
      store: { findMany: storeFindMany },
      product: { findMany: productFindMany },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: NotificationService,
          useValue: {
            notifyAdmins: jest.fn(),
            notifyUser: jest.fn(),
          },
        },
      ],
    }).compile();

    service = moduleRef.get<ProductService>(ProductService);
  });

  it('returns an empty array for an empty/blank query without touching the DB', async () => {
    const result = await service.search('   ');
    expect(result).toEqual([]);
    expect(productFindMany).not.toHaveBeenCalled();
  });

  it('returns salePrice = null when the store has no active sale', async () => {
    productFindMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'T-shirt',
        displayPrice: 100,
        storeId: 10,
        thumbnail: null,
        store: { id: 10, slug: 'shop', name: 'Shop' },
      },
    ]);
    storeFindMany.mockResolvedValueOnce([
      { id: 10, saleEnabled: false, saleDiscountPercent: 0, saleEndsAt: null },
    ]);

    const result = await service.search('shirt');
    expect(result).toHaveLength(1);
    expect(result[0].salePrice).toBeNull();
  });

  it('computes salePrice with 2-decimal rounding when sale is active', async () => {
    productFindMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Mug',
        displayPrice: 19.99,
        storeId: 10,
        thumbnail: null,
        store: { id: 10, slug: 'shop', name: 'Shop' },
      },
    ]);
    storeFindMany.mockResolvedValueOnce([
      { id: 10, saleEnabled: true, saleDiscountPercent: 20, saleEndsAt: null },
    ]);

    const result = await service.search('mug');
    // 19.99 * 0.8 = 15.992 → rounded to 15.99
    expect(result[0].salePrice).toBe(15.99);
  });

  it('ignores saleEnabled when saleDiscountPercent is 0', async () => {
    productFindMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Hat',
        displayPrice: 50,
        storeId: 10,
        thumbnail: null,
        store: null,
      },
    ]);
    storeFindMany.mockResolvedValueOnce([
      { id: 10, saleEnabled: true, saleDiscountPercent: 0, saleEndsAt: null },
    ]);

    const result = await service.search('hat');
    expect(result[0].salePrice).toBeNull();
  });

  it('honours saleEndsAt in the past (treats sale as inactive)', async () => {
    productFindMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Lamp',
        displayPrice: 80,
        storeId: 10,
        thumbnail: null,
        store: null,
      },
    ]);
    storeFindMany.mockResolvedValueOnce([
      {
        id: 10,
        saleEnabled: true,
        saleDiscountPercent: 25,
        saleEndsAt: new Date(Date.now() - 86_400_000), // yesterday
      },
    ]);

    const result = await service.search('lamp');
    expect(result[0].salePrice).toBeNull();
  });

  it('applies the per-store discount when multiple stores are returned in one query', async () => {
    productFindMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'A',
        displayPrice: 100,
        storeId: 10,
        thumbnail: null,
        store: null,
      },
      {
        id: 2,
        name: 'B',
        displayPrice: 200,
        storeId: 20,
        thumbnail: null,
        store: null,
      },
      {
        id: 3,
        name: 'C',
        displayPrice: 50,
        storeId: 10,
        thumbnail: null,
        store: null,
      },
    ]);
    storeFindMany.mockResolvedValueOnce([
      { id: 10, saleEnabled: true, saleDiscountPercent: 10, saleEndsAt: null },
      { id: 20, saleEnabled: false, saleDiscountPercent: 0, saleEndsAt: null },
    ]);

    const result = await service.search('foo');
    expect(result[0].salePrice).toBe(90); // 100 * 0.9
    expect(result[1].salePrice).toBeNull(); // store 20 inactive
    expect(result[2].salePrice).toBe(45); // 50 * 0.9
  });

  it('deduplicates store IDs into a single findMany call', async () => {
    productFindMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'A',
        displayPrice: 10,
        storeId: 10,
        thumbnail: null,
        store: null,
      },
      {
        id: 2,
        name: 'B',
        displayPrice: 20,
        storeId: 10,
        thumbnail: null,
        store: null,
      },
      {
        id: 3,
        name: 'C',
        displayPrice: 30,
        storeId: 10,
        thumbnail: null,
        store: null,
      },
    ]);
    storeFindMany.mockResolvedValueOnce([
      { id: 10, saleEnabled: true, saleDiscountPercent: 50, saleEndsAt: null },
    ]);

    await service.search('foo');
    expect(storeFindMany).toHaveBeenCalledTimes(1);
    const calls = storeFindMany.mock.calls as Array<
      [{ where: { id: { in: number[] } } }]
    >;
    expect(calls[0][0].where.id.in).toEqual([10]);
  });
});

/**
 * Authorization tests for the mutating paths. A product belongs to a store,
 * and the store has an owner (Store.userId). Only that owner — or an admin —
 * may update or delete the product. Anyone else must be rejected with 403.
 */
describe('ProductService — ownership enforcement', () => {
  let service: ProductService;
  let findUnique: jest.Mock;
  let update: jest.Mock;
  let del: jest.Mock;

  const OWNER = { id: 'owner-1', role: 'SELLER' };
  const OTHER = { id: 'intruder-9', role: 'SELLER' };
  const ADMIN = { id: 'admin-1', role: 'ADMIN' };

  beforeEach(async () => {
    findUnique = jest.fn().mockResolvedValue({
      id: 1,
      name: 'T-shirt',
      storeId: 10,
      store: { id: 10, userId: OWNER.id },
    });
    update = jest.fn().mockResolvedValue({ id: 1 });
    del = jest.fn().mockResolvedValue({ id: 1 });

    const prismaMock = {
      product: { findUnique, update, delete: del },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: NotificationService,
          useValue: { notifyAdmins: jest.fn(), notifyUser: jest.fn() },
        },
      ],
    }).compile();

    service = moduleRef.get<ProductService>(ProductService);
  });

  it('rejects update from a non-owner seller with ForbiddenException', async () => {
    await expect(service.update(1, {}, OTHER)).rejects.toMatchObject({
      status: 403,
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('allows the owning seller to update their product', async () => {
    await service.update(1, { name: 'New name' }, OWNER);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('allows an admin to update any product', async () => {
    await service.update(1, { name: 'New name' }, ADMIN);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('rejects delete from a non-owner seller with ForbiddenException', async () => {
    await expect(service.remove(1, OTHER)).rejects.toMatchObject({
      status: 403,
    });
    expect(del).not.toHaveBeenCalled();
  });

  it('allows the owning seller to delete their product', async () => {
    await service.remove(1, OWNER);
    expect(del).toHaveBeenCalledTimes(1);
  });
});

describe('ProductService — setEmbedding', () => {
  let service: ProductService;
  let productFindUnique: jest.Mock;
  let productUpdate: jest.Mock;

  const vector = Array.from({ length: 768 }, (_, i) => i / 768);

  beforeEach(async () => {
    productFindUnique = jest.fn();
    productUpdate = jest.fn();

    const prismaMock = {
      product: { findUnique: productFindUnique, update: productUpdate },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: NotificationService,
          useValue: { notifyAdmins: jest.fn(), notifyUser: jest.fn() },
        },
      ],
    }).compile();

    service = moduleRef.get<ProductService>(ProductService);
  });

  it('persists the vector and returns ok when the product exists', async () => {
    productFindUnique.mockResolvedValueOnce({ id: 1 });
    productUpdate.mockResolvedValueOnce({ id: 1 });

    const result = await service.setEmbedding(1, vector);

    expect(result).toEqual({ ok: true });
    expect(productUpdate).toHaveBeenCalledTimes(1);
    const callArgs = productUpdate.mock.calls[0] as [
      { where: { id: number }; data: { embedding: number[] } },
    ];
    expect(callArgs[0].where).toEqual({ id: 1 });
    expect(callArgs[0].data.embedding).toEqual(vector);
  });

  it('throws NotFound and does not update when the product is absent', async () => {
    productFindUnique.mockResolvedValueOnce(null);

    await expect(service.setEmbedding(999, vector)).rejects.toMatchObject({
      status: 404,
    });
    expect(productUpdate).not.toHaveBeenCalled();
  });
});
