import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';

/**
 * After the precomputed-embeddings engine was removed, getSuggestions is a
 * placeholder: it validates the product exists and returns an empty payload.
 * The live n8n AI workflow and the deterministic Prisma fallback are added in
 * later slices; the endpoint and response contract are kept so the frontend
 * ProductSuggestions component continues to render nothing for now.
 */
describe('ProductService — getSuggestions (placeholder)', () => {
  let service: ProductService;
  let productFindUnique: jest.Mock;

  beforeEach(async () => {
    productFindUnique = jest.fn();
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

  it('throws NotFound when the viewed product does not exist', async () => {
    productFindUnique.mockResolvedValueOnce(null);

    await expect(service.getSuggestions(1)).rejects.toMatchObject({
      status: 404,
    });
  });

  it('returns an empty payload for an existing product', async () => {
    productFindUnique.mockResolvedValueOnce({ id: 1 });

    const result = await service.getSuggestions(1);

    expect(result).toEqual({ betterDeal: null, alternatives: [] });
  });
});
