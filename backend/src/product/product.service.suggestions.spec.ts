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
    // No live webhook configured: getSuggestions uses the deterministic query.
    delete process.env.N8N_SUGGEST_WEBHOOK_URL;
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

/**
 * getSuggestions calls the live n8n workflow first, validates its ids at serve
 * time, and falls back to the deterministic query on any failure. The webhook
 * (global.fetch) is mocked so no network is touched.
 */
describe('ProductService — getSuggestions (live workflow)', () => {
  let service: ProductService;
  let productFindUnique: jest.Mock;
  let productFindFirst: jest.Mock;
  let productFindMany: jest.Mock;
  let fetchMock: jest.Mock;

  const ORIGINAL_ENV = { ...process.env };
  const WEBHOOK_URL = 'http://n8n.test/webhook/cheebo-suggest';
  const store = { id: 3, slug: 'store-c', name: 'Store C' };

  const viewed = {
    id: 1,
    name: 'Widget Pro',
    description: 'A pro widget',
    displayPrice: 60,
    subcategoryId: 7,
    subcategory: { name: 'Widgets' },
    tags: [{ id: 10, name: 'pro' }],
  };

  const card2 = {
    id: 2,
    name: 'Widget Pro (cheaper)',
    displayPrice: 50,
    stock: 3,
    store,
    thumbnail: null,
  };
  const card3 = {
    id: 3,
    name: 'Widget Lite',
    displayPrice: 70,
    stock: 2,
    store,
    thumbnail: null,
  };

  const respondWith = (body: unknown, ok = true): void => {
    fetchMock.mockResolvedValueOnce({
      ok,
      text: jest.fn().mockResolvedValue(JSON.stringify(body)),
    } as unknown as Response);
  };

  beforeEach(async () => {
    process.env.N8N_SUGGEST_WEBHOOK_URL = WEBHOOK_URL;
    process.env.N8N_WEBHOOK_SECRET = 'secret-key';

    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    productFindUnique = jest.fn().mockResolvedValue(viewed);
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

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('posts the viewed product to the webhook and returns the validated cards', async () => {
    respondWith({ betterDeal: 2, alternatives: [3] });
    productFindMany.mockResolvedValueOnce([card2, card3]);

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: card2, alternatives: [card3] });
    // Lived off the workflow, not the deterministic fallback.
    expect(productFindFirst).not.toHaveBeenCalled();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(WEBHOOK_URL);
    expect((init.headers as Record<string, string>)['x-api-key']).toBe(
      'secret-key',
    );
    const body = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(body).toMatchObject({
      id: 1,
      name: 'Widget Pro',
      category: 'Widgets',
      tags: ['pro'],
      price: 60,
    });
  });

  it('drops a better deal that is not genuinely cheaper than the viewed product', async () => {
    respondWith({ betterDeal: 2, alternatives: [3] });
    productFindMany.mockResolvedValueOnce([
      { ...card2, displayPrice: 65 },
      card3,
    ]);

    const result = await service.getSuggestions(1);

    expect(result.betterDeal).toBeNull();
    expect(result.alternatives).toEqual([card3]);
  });

  it('drops ineligible and unknown alternative ids', async () => {
    respondWith({ betterDeal: 2, alternatives: [3, 999] });
    // Only the eligible cards come back from the validation query (999 absent).
    productFindMany.mockResolvedValueOnce([card2, card3]);

    const result = await service.getSuggestions(1);

    expect(result.alternatives).toEqual([card3]);
  });

  it('falls back to the deterministic query when the webhook errors', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    productFindFirst.mockResolvedValueOnce(card2); // fallback betterDeal
    productFindMany.mockResolvedValueOnce([card3]); // fallback alternatives

    const result = await service.getSuggestions(1);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ betterDeal: card2, alternatives: [card3] });
  });

  it('falls back when the webhook responds with a non-2xx status', async () => {
    respondWith({ betterDeal: 2, alternatives: [3] }, false);
    productFindFirst.mockResolvedValueOnce(card2);
    productFindMany.mockResolvedValueOnce([card3]);

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: card2, alternatives: [card3] });
  });

  it('falls back when the workflow output is malformed', async () => {
    respondWith({ unexpected: 'shape' });
    productFindFirst.mockResolvedValueOnce(card2);
    productFindMany.mockResolvedValueOnce([card3]);

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: card2, alternatives: [card3] });
  });

  it('falls back when the workflow returns an empty result', async () => {
    respondWith({ betterDeal: null, alternatives: [] });
    productFindFirst.mockResolvedValueOnce(card2);
    productFindMany.mockResolvedValueOnce([card3]);

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: card2, alternatives: [card3] });
  });

  it('falls back when every returned id is dropped by validation', async () => {
    respondWith({ betterDeal: 2, alternatives: [3] });
    productFindMany.mockResolvedValueOnce([]); // validation: all ineligible
    productFindFirst.mockResolvedValueOnce(card2); // fallback betterDeal
    productFindMany.mockResolvedValueOnce([card3]); // fallback alternatives

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: card2, alternatives: [card3] });
  });

  it('returns an empty payload when both the workflow and the fallback are empty', async () => {
    fetchMock.mockRejectedValueOnce(new Error('timeout'));
    productFindFirst.mockResolvedValueOnce(null);
    productFindMany.mockResolvedValueOnce([]);

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: null, alternatives: [] });
  });
});
