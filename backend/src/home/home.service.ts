import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

const MAX_PRODUCTS = Number(process.env.MAX_FEATURED_PRODUCTS) || 10;
const MAX_STORES = Number(process.env.MAX_FEATURED_STORES) || 4;

const productSelect = {
  id: true,
  name: true,
  displayPrice: true,
  stock: true,
  status: true,
  thumbnail: { select: { url: true } },
  store: { select: { id: true, slug: true, name: true } },
  images: { select: { id: true, url: true } },
} as const;

const storeSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  logoUrl: true,
  thumbnailUrl: true,
  currentStatus: true,
  createdAt: true,
  userId: true,
  _count: { select: { products: true } },
  statusLogs: {
    select: {
      id: true,
      status: true,
      reason: true,
      title: true,
      description: true,
      isResolved: true,
      resolvedAt: true,
      createdAt: true,
      storeId: true,
    },
  },
} as const;

@Injectable()
export class HomeService {
  constructor(private readonly prisma: PrismaService) {}

  async getFeatured() {
    const [featuredProducts, featuredStores] = await Promise.all([
      this.prisma.featuredProduct.findMany({
        where: { product: { isBanned: false, verificationStatus: 'APPROVED' } },
        orderBy: { position: 'asc' },
        include: { product: { select: productSelect } },
      }),
      this.prisma.featuredStore.findMany({
        orderBy: { position: 'asc' },
        include: { store: { select: storeSelect } },
      }),
    ]);

    // Fall back to latest when nothing configured
    const products =
      featuredProducts.length > 0
        ? featuredProducts.map((fp) => fp.product)
        : await this.prisma.product.findMany({
            take: MAX_PRODUCTS,
            orderBy: { id: 'desc' },
            where: { isBanned: false, verificationStatus: 'APPROVED' },
            select: productSelect,
          });

    const stores =
      featuredStores.length > 0
        ? featuredStores
            .map((fs) => fs.store)
            .filter((s) => s.currentStatus === 'ACTIVE')
        : await this.prisma.store.findMany({
            take: MAX_STORES,
            orderBy: { createdAt: 'desc' },
            where: { currentStatus: 'ACTIVE' },
            select: storeSelect,
          });

    return { products, stores };
  }

  async setFeaturedProducts(items: { productId: number; position: number }[]) {
    const capped = items.slice(0, MAX_PRODUCTS);
    await this.prisma.$transaction([
      this.prisma.featuredProduct.deleteMany(),
      this.prisma.featuredProduct.createMany({ data: capped }),
    ]);
    return this.getFeatured();
  }

  async setFeaturedStores(items: { storeId: number; position: number }[]) {
    const capped = items.slice(0, MAX_STORES);
    await this.prisma.$transaction([
      this.prisma.featuredStore.deleteMany(),
      this.prisma.featuredStore.createMany({ data: capped }),
    ]);
    return this.getFeatured();
  }

  async getFeaturedProductIds(): Promise<number[]> {
    const rows = await this.prisma.featuredProduct.findMany({
      orderBy: { position: 'asc' },
      select: { productId: true },
    });
    return rows.map((r) => r.productId);
  }

  async getFeaturedStoreIds(): Promise<number[]> {
    const rows = await this.prisma.featuredStore.findMany({
      orderBy: { position: 'asc' },
      select: { storeId: true },
    });
    return rows.map((r) => r.storeId);
  }
}
