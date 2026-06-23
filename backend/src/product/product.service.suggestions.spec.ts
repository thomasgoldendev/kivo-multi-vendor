import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { SUGGESTION_MAX_ALTERNATIVES } from './suggestions.constants';

/**
 * getSuggestions deterministic baseline (the fallback the live n8n workflow
 * defers to): a cheaper same-subcategory "better deal" plus tag-overlap
 * "alternatives", all eligible and excluding the viewed product. Prisma is
 * mocked so the eligibility/selection logic is exercised without a DB.
 */
describe('ProductService — getSuggestions (deterministic fallback)', () => {
  let service: ProductService;
  let productFindUnique: jest.Mock;
  let productFindFirst: jest.Mock;
  let productFindMany: jest.Mock;

  const store = { id: 3, slug: 'store-c', name: 'Store C' };

  const viewed = {
    id: 1,
    displayPrice: 60,
    subcategoryId: 7,
    tags: [{ id: 10 }, { id: 11 }],
  };

  const deal = {
    id: 2,
    name: 'Same item, cheaper',
    displayPrice: 50,
    stock: 3,
    store,
    thumbnail: { url: '/u/2.png' },
  };

  const alternative = {
    id: 3,
    name: 'Substitute',
    displayPrice: 70,
    stock: 2,
    store,
    thumbnail: null,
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

  it('throws NotFound when the viewed product does not exist', async () => {
    productFindUnique.mockResolvedValueOnce(null);

    await expect(service.getSuggestions(1)).rejects.toMatchObject({
      status: 404,
    });
    expect(productFindFirst).not.toHaveBeenCalled();
    expect(productFindMany).not.toHaveBeenCalled();
  });

  it('returns a cheaper same-subcategory betterDeal and tag-overlap alternatives', async () => {
    productFindUnique.mockResolvedValueOnce(viewed);
    productFindFirst.mockResolvedValueOnce(deal);
    productFindMany.mockResolvedValueOnce([alternative]);

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: deal, alternatives: [alternative] });
  });

  it('returns a null betterDeal when nothing cheaper qualifies', async () => {
    productFindUnique.mockResolvedValueOnce(viewed);
    productFindFirst.mockResolvedValueOnce(null);
    productFindMany.mockResolvedValueOnce([]);

    const result = await service.getSuggestions(1);

    expect(result.betterDeal).toBeNull();
  });

  it('queries only eligible cheaper same-subcategory items, excluding the viewed product', async () => {
    productFindUnique.mockResolvedValueOnce(viewed);
    productFindFirst.mockResolvedValueOnce(null);
    productFindMany.mockResolvedValueOnce([]);

    await service.getSuggestions(1);

    const where = (
      productFindFirst.mock.calls[0] as [{ where: Record<string, unknown> }]
    )[0].where;
    expect(where).toMatchObject({
      subcategoryId: 7,
      isBanned: false,
      verificationStatus: 'APPROVED',
      status: 'AVAILABLE',
      stock: { gt: 0 },
      id: { not: 1 },
      displayPrice: { lt: 60 },
    });
  });

  it('queries eligible tag-overlap same-subcategory alternatives, excluding the viewed product and the better deal, capped', async () => {
    productFindUnique.mockResolvedValueOnce(viewed);
    productFindFirst.mockResolvedValueOnce(deal);
    productFindMany.mockResolvedValueOnce([alternative]);

    await service.getSuggestions(1);

    const call = productFindMany.mock.calls[0] as [
      {
        where: {
          id: { notIn: number[] };
          tags: { some: { id: { in: number[] } } };
        };
        orderBy: unknown;
        take: number;
      },
    ];
    expect(call[0].where).toMatchObject({
      subcategoryId: 7,
      isBanned: false,
      verificationStatus: 'APPROVED',
      status: 'AVAILABLE',
      stock: { gt: 0 },
    });
    expect(call[0].where.id.notIn).toEqual(expect.arrayContaining([1, 2]));
    expect(call[0].where.tags.some.id.in).toEqual([10, 11]);
    expect(call[0].orderBy).toEqual({ orderItems: { _count: 'desc' } });
    expect(call[0].take).toBe(SUGGESTION_MAX_ALTERNATIVES);
  });

  it('returns no alternatives and never queries them when the viewed product has no tags', async () => {
    productFindUnique.mockResolvedValueOnce({ ...viewed, tags: [] });
    productFindFirst.mockResolvedValueOnce(deal);

    const result = await service.getSuggestions(1);

    expect(result.alternatives).toEqual([]);
    expect(productFindMany).not.toHaveBeenCalled();
  });
});
