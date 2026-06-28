import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';

/**
 * findOne is the product-detail read; it must surface the effective sale price
 * so the product page can show a discount when the owning store has an active
 * sale (the same rule the list endpoints already apply).
 */
describe('ProductService — findOne sale price', () => {
  let service: ProductService;
  let productFindUnique: jest.Mock;

  const baseProduct = {
    id: 1,
    name: 'Mug',
    displayPrice: 100,
    storeId: 10,
    store: { id: 10, slug: 'shop', name: 'Shop' },
  };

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

  it('returns the discounted salePrice when the store has an active sale', async () => {
    productFindUnique.mockResolvedValueOnce({
      ...baseProduct,
      store: {
        ...baseProduct.store,
        saleEnabled: true,
        saleDiscountPercent: 20,
        saleEndsAt: null,
      },
    });

    const product = (await service.findOne(1)) as unknown as {
      salePrice: number | null;
    };

    expect(product.salePrice).toBe(80);
  });

  it('returns the discounted salePrice when the product has its own active sale', async () => {
    productFindUnique.mockResolvedValueOnce({
      ...baseProduct,
      saleEnabled: true,
      saleDiscountPercent: 30,
      saleEndsAt: null,
      store: {
        ...baseProduct.store,
        saleEnabled: false,
        saleDiscountPercent: 0,
        saleEndsAt: null,
      },
    });

    const product = (await service.findOne(1)) as unknown as {
      salePrice: number | null;
    };

    expect(product.salePrice).toBe(70);
  });

  it('applies the larger discount when both the product and store are on sale', async () => {
    productFindUnique.mockResolvedValueOnce({
      ...baseProduct,
      saleEnabled: true,
      saleDiscountPercent: 10,
      saleEndsAt: null,
      store: {
        ...baseProduct.store,
        saleEnabled: true,
        saleDiscountPercent: 40,
        saleEndsAt: null,
      },
    });

    const product = (await service.findOne(1)) as unknown as {
      salePrice: number | null;
    };

    expect(product.salePrice).toBe(60);
  });

  it('returns salePrice null when the store has no active sale', async () => {
    productFindUnique.mockResolvedValueOnce({
      ...baseProduct,
      store: {
        ...baseProduct.store,
        saleEnabled: false,
        saleDiscountPercent: 0,
        saleEndsAt: null,
      },
    });

    const product = (await service.findOne(1)) as unknown as {
      salePrice: number | null;
    };

    expect(product.salePrice).toBeNull();
  });
});
