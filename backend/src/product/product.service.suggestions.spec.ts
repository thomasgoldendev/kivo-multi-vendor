import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { SUGGESTION_MIN_PRICE_DELTA } from './suggestions.constants';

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
