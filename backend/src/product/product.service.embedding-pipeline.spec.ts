import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';

/**
 * Unit tests for the embedding-generation trigger (submitForEmbedding). The
 * n8n webhook call is fire-and-forget; we mock global.fetch and the Prisma
 * read so no network or DB is touched.
 */
describe('ProductService — submitForEmbedding', () => {
  let service: ProductService;
  let productFindUnique: jest.Mock;
  let fetchMock: jest.Mock;

  const ORIGINAL_ENV = { ...process.env };

  beforeEach(async () => {
    productFindUnique = jest.fn();
    fetchMock = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as unknown as typeof fetch;

    const prismaMock = { product: { findUnique: productFindUnique } };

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

  it('is a no-op (no DB read, no fetch) when the embed webhook URL is unset', async () => {
    delete process.env.N8N_EMBED_WEBHOOK_URL;

    const result = await service.submitForEmbedding(1);

    expect(result).toEqual({ ok: true });
    expect(productFindUnique).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts the product text payload to the embed webhook with the api key', async () => {
    process.env.N8N_EMBED_WEBHOOK_URL = 'http://n8n:5678/webhook/cheebo-embed';
    process.env.N8N_WEBHOOK_SECRET = 'secret-key';
    productFindUnique.mockResolvedValueOnce({
      id: 7,
      name: 'Xbox Controller',
      description: 'Wireless gamepad',
      subcategory: { name: 'Controllers' },
      tags: [{ name: 'gaming' }, { name: 'xbox' }],
    });

    const result = await service.submitForEmbedding(7);

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://n8n:5678/webhook/cheebo-embed');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['x-api-key']).toBe(
      'secret-key',
    );
    const body = JSON.parse(init.body as string) as {
      id: number;
      name: string;
      description: string;
      categoryName: string;
      tags: string[];
    };
    expect(body).toEqual({
      id: 7,
      name: 'Xbox Controller',
      description: 'Wireless gamepad',
      categoryName: 'Controllers',
      tags: ['gaming', 'xbox'],
    });
  });

  it('does not throw when the product is missing', async () => {
    process.env.N8N_EMBED_WEBHOOK_URL = 'http://n8n:5678/webhook/cheebo-embed';
    productFindUnique.mockResolvedValueOnce(null);

    await expect(service.submitForEmbedding(999)).resolves.toEqual({
      ok: true,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('ProductService — embedding triggers', () => {
  let service: ProductService;
  let fetchMock: jest.Mock;
  let productUpdate: jest.Mock;
  let storeFindUnique: jest.Mock;

  const ORIGINAL_ENV = { ...process.env };

  const productRecord = {
    id: 7,
    name: 'Xbox Controller',
    description: 'Wireless gamepad',
    storeId: 3,
    subcategory: { name: 'Controllers' },
    tags: [{ name: 'gaming' }],
  };

  beforeEach(async () => {
    process.env.N8N_EMBED_WEBHOOK_URL = 'http://n8n:5678/webhook/cheebo-embed';
    fetchMock = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as unknown as typeof fetch;
    productUpdate = jest.fn().mockResolvedValue(productRecord);
    storeFindUnique = jest.fn().mockResolvedValue({ userId: 'owner-1' });

    const prismaMock = {
      product: {
        findUnique: jest.fn().mockResolvedValue(productRecord),
        update: productUpdate,
      },
      store: { findUnique: storeFindUnique },
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: NotificationService,
          useValue: {
            notifyAdmins: jest.fn().mockResolvedValue(undefined),
            notifyUser: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = moduleRef.get<ProductService>(ProductService);
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('fires the embed webhook when a product is approved', async () => {
    await service.verify(7, { status: 'APPROVED' } as never);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe('http://n8n:5678/webhook/cheebo-embed');
  });

  it('does not fire the embed webhook when a product is rejected', async () => {
    await service.verify(7, { status: 'REJECTED' } as never);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('re-embeds when an edit changes the name', async () => {
    await service.update(
      7,
      { name: 'New name' },
      { id: 'owner-1', role: 'ADMIN' },
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not re-embed when an edit touches no embedded field', async () => {
    await service.update(7, { price: 9.99 }, { id: 'owner-1', role: 'ADMIN' });

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
