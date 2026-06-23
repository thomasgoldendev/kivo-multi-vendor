import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import {
  SUGGESTION_MIN_PRICE_DELTA,
  SUGGESTION_SIMILARITY_FLOOR,
} from './suggestions.constants';

/**
 * Unit tests for Tier 1 of the product suggestions ("same item, cheaper").
 * Prisma is mocked so we exercise the eligibility/selection logic without a DB.
 */
describe('ProductService — getSuggestions (Tier 1 better deal)', () => {
  let service: ProductService;
  let productFindUnique: jest.Mock;
  let productFindFirst: jest.Mock;

  const viewed = {
    id: 1,
    name: 'Xbox Wireless Controller',
    displayPrice: 60,
    subcategoryId: 7,
  };

  beforeEach(async () => {
    productFindUnique = jest.fn();
    productFindFirst = jest.fn();

    const prismaMock = {
      product: { findUnique: productFindUnique, findFirst: productFindFirst },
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

  it('throws NotFound when the viewed product does not exist', async () => {
    productFindUnique.mockResolvedValueOnce(null);

    await expect(service.getSuggestions(1)).rejects.toMatchObject({
      status: 404,
    });
    expect(productFindFirst).not.toHaveBeenCalled();
  });

  it('returns no betterDeal and empty alternatives when nothing qualifies', async () => {
    productFindUnique.mockResolvedValueOnce(viewed);
    productFindFirst.mockResolvedValueOnce(null);

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: null, alternatives: [] });
  });

  it('returns the cheapest eligible candidate as the betterDeal', async () => {
    productFindUnique.mockResolvedValueOnce(viewed);
    const card = {
      id: 2,
      name: 'Xbox Wireless Controller White',
      displayPrice: 52,
      stock: 5,
      store: { id: 3, slug: 'store-c', name: 'Store C' },
      thumbnail: { url: '/u/x.png' },
    };
    productFindFirst.mockResolvedValueOnce(card);

    const result = await service.getSuggestions(1);

    expect(result.betterDeal).toEqual(card);
    expect(result.alternatives).toEqual([]);
  });

  it('queries only eligible cheaper same-subcategory items, excluding the viewed product', async () => {
    productFindUnique.mockResolvedValueOnce(viewed);
    productFindFirst.mockResolvedValueOnce(null);

    await service.getSuggestions(1);

    expect(productFindFirst).toHaveBeenCalledTimes(1);
    const callArgs = productFindFirst.mock.calls[0] as [
      {
        where: {
          id: { not: number };
          subcategoryId: number;
          isBanned: boolean;
          stock: { gt: number };
          displayPrice: { lt: number };
          verificationStatus: string;
          status: string;
          AND: { name: { contains: string } }[];
        };
      },
    ];
    const where = callArgs[0].where;
    expect(where.id).toEqual({ not: 1 });
    expect(where.subcategoryId).toBe(7);
    expect(where.isBanned).toBe(false);
    expect(where.stock).toEqual({ gt: 0 });
    expect(where.verificationStatus).toBe('APPROVED');
    expect(where.status).toBe('AVAILABLE');
    expect(where.displayPrice.lt).toBeCloseTo(
      60 * (1 - SUGGESTION_MIN_PRICE_DELTA),
    );
    expect(where.AND).toEqual([
      { name: { contains: 'xbox' } },
      { name: { contains: 'wireless' } },
      { name: { contains: 'controller' } },
    ]);
  });

  it('does not query candidates when the viewed name has no significant terms', async () => {
    productFindUnique.mockResolvedValueOnce({ ...viewed, name: 'a b' });

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: null, alternatives: [] });
    expect(productFindFirst).not.toHaveBeenCalled();
  });
});

describe('ProductService — getSuggestions (Tier 2 alternatives)', () => {
  let service: ProductService;
  let productFindUnique: jest.Mock;
  let productFindFirst: jest.Mock;
  let productFindMany: jest.Mock;

  const viewedWithEmbedding = {
    id: 1,
    name: 'Xbox Wireless Controller',
    displayPrice: 60,
    subcategoryId: 7,
    embedding: [1, 0],
  };

  beforeEach(async () => {
    productFindUnique = jest.fn();
    productFindFirst = jest.fn();
    productFindMany = jest.fn();

    const prismaMock = {
      product: {
        findUnique: productFindUnique,
        findFirst: productFindFirst,
        findMany: productFindMany,
      },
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

  it('returns no alternatives and never queries candidates when the viewed product has no embedding', async () => {
    productFindUnique.mockResolvedValueOnce({
      id: 1,
      name: 'Xbox Wireless Controller',
      displayPrice: 60,
      subcategoryId: 7,
      embedding: null,
    });
    productFindFirst.mockResolvedValueOnce(null);

    const result = await service.getSuggestions(1);

    expect(result.alternatives).toEqual([]);
    expect(productFindMany).not.toHaveBeenCalled();
  });

  it('ranks candidates by similarity, applies the floor and cap, and excludes the viewed + betterDeal products', async () => {
    productFindUnique.mockResolvedValueOnce(viewedWithEmbedding);
    productFindFirst.mockResolvedValueOnce({ id: 2, displayPrice: 52 });

    const near = {
      id: 3,
      name: 'PowerA Controller',
      displayPrice: 35,
      stock: 5,
      store: { id: 9, slug: 'store-x', name: 'Store X' },
      thumbnail: null,
      embedding: [0.95, 0.05],
    };
    const orthogonal = {
      id: 4,
      name: 'Gaming Headset',
      displayPrice: 40,
      stock: 5,
      store: { id: 9, slug: 'store-x', name: 'Store X' },
      thumbnail: null,
      embedding: [0, 1],
    };
    productFindMany.mockResolvedValueOnce([near, orthogonal]);

    const result = await service.getSuggestions(1);

    // Only the near-similar candidate clears the floor; embedding is stripped.
    expect(result.alternatives).toEqual([
      {
        id: 3,
        name: 'PowerA Controller',
        displayPrice: 35,
        stock: 5,
        store: { id: 9, slug: 'store-x', name: 'Store X' },
        thumbnail: null,
      },
    ]);

    const callArgs = productFindMany.mock.calls[0] as [
      {
        where: {
          id: { notIn: number[] };
          subcategoryId: number;
          isBanned: boolean;
          stock: { gt: number };
          verificationStatus: string;
          status: string;
        };
      },
    ];
    const where = callArgs[0].where;
    expect(where.id.notIn).toEqual(expect.arrayContaining([1, 2]));
    expect(where.subcategoryId).toBe(7);
    expect(where.stock).toEqual({ gt: 0 });
    expect(where.verificationStatus).toBe('APPROVED');
    expect(where.status).toBe('AVAILABLE');
    expect(SUGGESTION_SIMILARITY_FLOOR).toBeGreaterThan(0);
  });
});
