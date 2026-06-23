import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { VerifyProductDto } from './dto/verify-product.dto';
import { AiReviewDto, AiDecision } from 'src/common/dto/ai-review.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  Prisma,
  Product,
  ProductStatus,
  VerificationStatus,
} from 'src/generated/prisma/client';
import {
  extractSignificantTerms,
  topSimilar,
  toVector,
} from './suggestions.helpers';
import {
  SUGGESTION_MAX_ALTERNATIVES,
  SUGGESTION_MIN_PRICE_DELTA,
  SUGGESTION_SIMILARITY_FLOOR,
} from './suggestions.constants';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';
import { computeUnitPrice, isSaleActive } from 'src/common/pricing';
import { NotificationService } from 'src/notification/notification.service';
import { NOTIFICATION_EVENTS } from 'src/notification/notification.events';

export interface SuggestionCard {
  id: number;
  name: string;
  displayPrice: number;
  stock: number;
  store: { id: number; slug: string; name: string } | null;
  thumbnail: { url: string } | null;
}

export interface ProductSuggestions {
  betterDeal: SuggestionCard | null;
  alternatives: SuggestionCard[];
}

@Injectable()
export class ProductService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  private readonly includeRelations = {
    store: true,
    subcategory: true,
    images: true,
    tags: true,
    thumbnail: true,
  } as const;

  private buildOrderBy(
    sort: PaginationDto['sort'],
  ): { id: 'desc' } | { displayPrice: 'asc' } | { displayPrice: 'desc' } {
    if (sort === 'price-asc') return { displayPrice: 'asc' };
    if (sort === 'price-desc') return { displayPrice: 'desc' };
    return { id: 'desc' };
  }

  /** Batch-fetch store sale settings and attach salePrice to each product. */
  private async applySalePrices<
    T extends { storeId: number; displayPrice: number },
  >(products: T[]): Promise<(T & { salePrice: number | null })[]> {
    if (!products.length) return [];
    const storeIds = [...new Set(products.map((p) => p.storeId))];
    const stores = await this.prismaService.store.findMany({
      where: { id: { in: storeIds } },
      select: {
        id: true,
        saleEnabled: true,
        saleDiscountPercent: true,
        saleEndsAt: true,
      },
    });
    const saleMap = new Map(stores.map((s) => [s.id, s]));
    const now = new Date();
    return products.map((p) => {
      const s = saleMap.get(p.storeId);
      return {
        ...p,
        salePrice: isSaleActive(s, now)
          ? computeUnitPrice(p.displayPrice, s, now)
          : null,
      };
    });
  }

  async create(
    createProductDto: CreateProductDto,
    user: { id: string; role: string },
  ): Promise<Product> {
    const { tagIds, ...data } = createProductDto;

    // Sellers must own at least one ACTIVE (verified) store before adding products
    if (user.role !== 'ADMIN') {
      const activeStore = await this.prismaService.store.findFirst({
        where: { userId: user.id, currentStatus: 'ACTIVE' },
        select: { id: true },
      });
      if (!activeStore) {
        throw new BadRequestException(
          'You must have at least one verified store before you can create products.',
        );
      }
    }

    // Enforce free-tier product limit per store
    const freeTierMax = parseInt(
      process.env.FREE_TIER_MAX_PRODUCTS ?? '10',
      10,
    );
    const store = await this.prismaService.store.findUnique({
      where: { id: data.storeId },
      select: { user: { select: { isPremium: true } } },
    });
    if (store && !store.user.isPremium) {
      const count = await this.prismaService.product.count({
        where: { storeId: data.storeId },
      });
      if (count >= freeTierMax) {
        throw new BadRequestException(
          `Free accounts can only have up to ${freeTierMax} products per store. Upgrade to premium for unlimited products.`,
        );
      }
    }

    const product = await this.prismaService.product.create({
      data: {
        ...data,
        tags: tagIds?.length
          ? { connect: tagIds.map((id) => ({ id })) }
          : undefined,
      },
      include: this.includeRelations,
    });

    // Notify all admins about the new product
    const storeName =
      (product as Product & { store: { name: string } | null }).store?.name ??
      `Store #${data.storeId}`;
    this.notificationService
      .notifyAdmins(
        NOTIFICATION_EVENTS.NEW_PRODUCT,
        'New product submitted',
        `"${product.name}" was submitted by ${storeName} and is awaiting verification.`,
        { productId: product.id, storeId: product.storeId },
      )
      .catch(() => undefined); // fire-and-forget, never block the response

    // NOTE: AI verification is NOT fired here — at creation the product has no
    // images yet (they are uploaded afterwards via POST /product/:id/image).
    // The client calls POST /product/:id/submit-verification once uploads are
    // done, which triggers verification with the images present on disk.

    return product;
  }

  /**
   * Fires the n8n AI verification webhook for a product. Intended to be called
   * after the product's images have been uploaded, so the webhook payload (and
   * the files it references) are complete.
   */
  async submitForVerification(id: number): Promise<{ ok: boolean }> {
    const product = (await this.findOne(id)) as Product & {
      subcategory: { name: string } | null;
      images: { url: string }[];
    };

    const verifyWebhookUrl = process.env.N8N_VERIFY_WEBHOOK_URL;
    if (verifyWebhookUrl) {
      fetch(verifyWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.N8N_WEBHOOK_SECRET ?? '',
        },
        body: JSON.stringify({
          type: 'product',
          id: product.id,
          name: product.name,
          description: product.description,
          categoryName: product.subcategory?.name ?? '',
          images: product.images.map((i) => i.url),
        }),
      }).catch(() => undefined);
    }

    return { ok: true };
  }

  /**
   * Fires the n8n embedding webhook for a product so its vector can be
   * (re)generated off the request path. No-op when the webhook is not
   * configured, mirroring submitForVerification. Fire-and-forget.
   */
  async submitForEmbedding(id: number): Promise<{ ok: boolean }> {
    const embedWebhookUrl = process.env.N8N_EMBED_WEBHOOK_URL;
    if (!embedWebhookUrl) return { ok: true };

    const product = await this.prismaService.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        subcategory: { select: { name: true } },
        tags: { select: { name: true } },
      },
    });
    if (!product) return { ok: true };

    fetch(embedWebhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.N8N_WEBHOOK_SECRET ?? '',
      },
      body: JSON.stringify({
        id: product.id,
        name: product.name,
        description: product.description,
        categoryName: product.subcategory?.name ?? '',
        tags: product.tags.map((tag) => tag.name),
      }),
    }).catch(() => undefined);

    return { ok: true };
  }

  /**
   * Stores a precomputed embedding vector on a product. Internal callback
   * target for the embedding pipeline (n8n -> Gemini -> here). The vector is
   * validated to EMBEDDING_DIMENSION by SetEmbeddingDto at the HTTP boundary;
   * this is the storage seam so the embedding source can change later without
   * touching callers.
   */
  async setEmbedding(
    id: number,
    embedding: number[],
  ): Promise<{ ok: boolean }> {
    const exists = await this.prismaService.product.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    await this.prismaService.product.update({
      where: { id },
      data: { embedding: embedding as Prisma.InputJsonValue },
    });

    return { ok: true };
  }

  findAll() {
    return this.prismaService.product.findMany({
      where: {
        isBanned: false,
        verificationStatus: VerificationStatus.APPROVED,
      },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        displayPrice: true,
        stock: true,
        status: true,
        storeId: true,
        subcategoryId: true,
        store: { select: { id: true, slug: true, name: true } },
        tags: { select: { id: true, name: true } },
        thumbnail: { select: { url: true } },
      },
    });
  }

  async findAllPaginated(
    { page = 1, limit = 10, sort, search }: PaginationDto,
    userId?: string,
    includeBanned = false,
    verificationStatus?: VerificationStatus,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const orderBy = this.buildOrderBy(sort);
    const where: Prisma.ProductWhereInput = {};
    if (search) where.name = { contains: search };
    if (userId) {
      where.store = { userId };
    } else if (includeBanned) {
      // admin: no extra filters
    } else {
      where.isBanned = false;
      where.verificationStatus = VerificationStatus.APPROVED;
    }
    if (verificationStatus) {
      where.verificationStatus = verificationStatus;
    }
    const select = {
      id: true,
      name: true,
      description: true,
      price: true,
      displayPrice: true,
      stock: true,
      status: true,
      isBanned: true,
      verificationStatus: true,
      verificationNote: true,
      aiReviewed: true,
      aiReviewNote: true,
      adminReviewed: true,
      storeId: true,
      subcategoryId: true,
      store: { select: { id: true, slug: true, name: true } },
      tags: { select: { id: true, name: true } },
      thumbnail: { select: { url: true } },
      images: { select: { id: true, url: true } },
    };
    const [data, total] = await Promise.all([
      this.prismaService.product.findMany({
        where,
        select,
        skip,
        take: limit,
        orderBy,
      }),
      this.prismaService.product.count({ where }),
    ]);

    const withSale = await this.applySalePrices(data as any[]);

    return {
      data: withSale,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async search(
    q: string,
    limit = 5,
  ): Promise<
    {
      id: number;
      name: string;
      displayPrice: number;
      salePrice: number | null;
      thumbnail: { url: string } | null;
      store: { id: number; name: string } | null;
    }[]
  > {
    if (!q.trim()) return [];
    const products = await this.prismaService.product.findMany({
      where: {
        isBanned: false,
        verificationStatus: VerificationStatus.APPROVED,
        name: { contains: q },
      },
      take: limit,
      orderBy: { id: 'desc' },
      select: {
        id: true,
        name: true,
        displayPrice: true,
        storeId: true,
        thumbnail: { select: { url: true } },
        store: { select: { id: true, slug: true, name: true } },
      },
    });
    return this.applySalePrices(products);
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.prismaService.product.findUnique({
      where: { id },
      include: this.includeRelations,
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  /**
   * Returns cross-store suggestions for a product: a cheaper same-item
   * "better deal" (or null) and substitute alternatives. Tier 1 (better deal)
   * is computed here; Tier 2 (alternatives) is added in a later slice.
   */
  async getSuggestions(id: number): Promise<ProductSuggestions> {
    const viewed = await this.prismaService.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        displayPrice: true,
        subcategoryId: true,
        embedding: true,
      },
    });
    if (!viewed) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    const betterDeal = await this.findBetterDeal(viewed);
    const excludeIds = [viewed.id, betterDeal?.id].filter(
      (value): value is number => typeof value === 'number',
    );
    const alternatives = await this.findAlternatives(viewed, excludeIds);
    return { betterDeal, alternatives };
  }

  /**
   * Finds the cheapest in-stock, approved same-item listing from another
   * product, in the same subcategory, whose name carries all the viewed
   * item's significant terms and undercuts it by at least the minimum delta.
   * Returns null when no meaningful match exists.
   */
  private async findBetterDeal(viewed: {
    id: number;
    name: string;
    displayPrice: number;
    subcategoryId: number;
  }): Promise<SuggestionCard | null> {
    const terms = extractSignificantTerms(viewed.name);
    if (terms.length === 0) return null;

    const maxPrice = viewed.displayPrice * (1 - SUGGESTION_MIN_PRICE_DELTA);

    const candidate = await this.prismaService.product.findFirst({
      where: {
        id: { not: viewed.id },
        subcategoryId: viewed.subcategoryId,
        isBanned: false,
        verificationStatus: VerificationStatus.APPROVED,
        status: ProductStatus.AVAILABLE,
        stock: { gt: 0 },
        displayPrice: { lt: maxPrice },
        AND: terms.map((term) => ({ name: { contains: term } })),
      },
      orderBy: [{ displayPrice: 'asc' }, { orderItems: { _count: 'desc' } }],
      select: {
        id: true,
        name: true,
        displayPrice: true,
        stock: true,
        store: { select: { id: true, slug: true, name: true } },
        thumbnail: { select: { url: true } },
      },
    });

    return candidate;
  }

  /**
   * Finds substitute "alternatives": same-subcategory, eligible products that
   * carry an embedding, ranked by cosine similarity to the viewed product's
   * vector, kept above the similarity floor and capped. Relevance only — price
   * is not a filter. Returns [] when the viewed product has no embedding yet.
   */
  private async findAlternatives(
    viewed: { subcategoryId: number; embedding: Prisma.JsonValue | null },
    excludeIds: number[],
  ): Promise<SuggestionCard[]> {
    const target = toVector(viewed.embedding);
    if (!target) return [];

    const candidates = await this.prismaService.product.findMany({
      where: {
        id: { notIn: excludeIds },
        subcategoryId: viewed.subcategoryId,
        isBanned: false,
        verificationStatus: VerificationStatus.APPROVED,
        status: ProductStatus.AVAILABLE,
        stock: { gt: 0 },
        embedding: { not: Prisma.DbNull },
      },
      select: {
        id: true,
        name: true,
        displayPrice: true,
        stock: true,
        store: { select: { id: true, slug: true, name: true } },
        thumbnail: { select: { url: true } },
        embedding: true,
      },
    });

    const scored: { vector: number[]; item: SuggestionCard }[] = [];
    for (const { embedding, ...card } of candidates) {
      const vector = toVector(embedding);
      if (vector) scored.push({ vector, item: card });
    }

    return topSimilar(
      target,
      scored,
      SUGGESTION_SIMILARITY_FLOOR,
      SUGGESTION_MAX_ALTERNATIVES,
    );
  }

  /**
   * Ensures the requesting user is allowed to mutate this product. Admins may
   * act on any product; everyone else must own the store the product belongs
   * to (Product -> Store.userId).
   */
  private assertOwnership(
    product: Product,
    user: { id: string; role: string },
  ): void {
    if (user.role === 'ADMIN') return;
    const storeOwnerId = (product as Product & { store?: { userId: string } })
      .store?.userId;
    if (storeOwnerId !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to modify this product',
      );
    }
  }

  async findByCategory(
    categoryId: number,
    { page = 1, limit = 10, sort }: PaginationDto,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const orderBy = this.buildOrderBy(sort);
    const where = {
      isBanned: false,
      verificationStatus: VerificationStatus.APPROVED,
      subcategory: { categoryId },
    };
    const select = {
      id: true,
      name: true,
      description: true,
      price: true,
      displayPrice: true,
      stock: true,
      status: true,
      storeId: true,
      subcategoryId: true,
      store: { select: { id: true, slug: true, name: true } },
      tags: { select: { id: true, name: true } },
      thumbnail: { select: { url: true } },
      images: { select: { id: true, url: true } },
    };
    const [data, total] = await Promise.all([
      this.prismaService.product.findMany({
        where,
        select,
        skip,
        take: limit,
        orderBy,
      }),
      this.prismaService.product.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByCategories(
    categoryIds: number[],
    subcategoryIds: number[],
    { page = 1, limit = 10, sort }: PaginationDto,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const orderBy = this.buildOrderBy(sort);
    const where: Prisma.ProductWhereInput = {
      isBanned: false,
      verificationStatus: VerificationStatus.APPROVED,
    };
    if (subcategoryIds.length > 0) {
      where.subcategoryId = { in: subcategoryIds };
    } else if (categoryIds.length > 0) {
      where.subcategory = { categoryId: { in: categoryIds } };
    }
    const select = {
      id: true,
      name: true,
      description: true,
      price: true,
      displayPrice: true,
      stock: true,
      status: true,
      storeId: true,
      subcategoryId: true,
      store: { select: { id: true, slug: true, name: true } },
      tags: { select: { id: true, name: true } },
      thumbnail: { select: { url: true } },
      images: { select: { id: true, url: true } },
    };
    const [data, total] = await Promise.all([
      this.prismaService.product.findMany({
        where,
        select,
        skip,
        take: limit,
        orderBy,
      }),
      this.prismaService.product.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByCategoryAndSubcategory(
    categoryId: number,
    subcategoryId: number,
    { page = 1, limit = 10, sort }: PaginationDto,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const orderBy = this.buildOrderBy(sort);
    const where = {
      isBanned: false,
      verificationStatus: VerificationStatus.APPROVED,
      subcategoryId,
      subcategory: { categoryId },
    };
    const select = {
      id: true,
      name: true,
      description: true,
      price: true,
      displayPrice: true,
      stock: true,
      status: true,
      storeId: true,
      subcategoryId: true,
      store: { select: { id: true, slug: true, name: true } },
      tags: { select: { id: true, name: true } },
      thumbnail: { select: { url: true } },
      images: { select: { id: true, url: true } },
    };
    const [data, total] = await Promise.all([
      this.prismaService.product.findMany({
        where,
        select,
        skip,
        take: limit,
        orderBy,
      }),
      this.prismaService.product.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByStore(
    storeId: number,
    { page = 1, limit = 20, sort }: PaginationDto,
    subcategoryIds?: number[],
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const orderBy = this.buildOrderBy(sort);
    const baseWhere: Prisma.ProductWhereInput = {
      isBanned: false,
      verificationStatus: VerificationStatus.APPROVED,
      storeId,
    };
    const where: Prisma.ProductWhereInput =
      subcategoryIds && subcategoryIds.length > 0
        ? { ...baseWhere, subcategoryId: { in: subcategoryIds } }
        : baseWhere;
    const select = {
      id: true,
      name: true,
      description: true,
      price: true,
      displayPrice: true,
      stock: true,
      status: true,
      storeId: true,
      subcategoryId: true,
      subcategory: {
        select: {
          id: true,
          name: true,
          category: { select: { id: true, name: true } },
        },
      },
      tags: { select: { id: true, name: true } },
      thumbnail: { select: { url: true } },
      images: { select: { id: true, url: true } },
    };
    const [data, total] = await Promise.all([
      this.prismaService.product.findMany({
        where,
        select,
        skip,
        take: limit,
        orderBy,
      }),
      this.prismaService.product.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findStoreCategories(storeId: number): Promise<
    {
      id: number;
      name: string;
      subcategories: { id: number; name: string; count: number }[];
    }[]
  > {
    const subcategories = await this.prismaService.subcategory.findMany({
      where: {
        products: { some: { storeId } },
      },
      select: {
        id: true,
        name: true,
        category: { select: { id: true, name: true } },
        _count: {
          select: {
            products: { where: { storeId } },
          },
        },
      },
    });

    const categoryMap = new Map<
      number,
      {
        id: number;
        name: string;
        subcategories: { id: number; name: string; count: number }[];
      }
    >();
    for (const sub of subcategories) {
      const cat = sub.category;
      if (!categoryMap.has(cat.id)) {
        categoryMap.set(cat.id, {
          id: cat.id,
          name: cat.name,
          subcategories: [],
        });
      }
      categoryMap.get(cat.id)!.subcategories.push({
        id: sub.id,
        name: sub.name,
        count: sub._count.products,
      });
    }

    return Array.from(categoryMap.values());
  }

  async findByStoreCards(
    storeId: number,
    { page = 1, limit = 20, sort }: PaginationDto,
    subcategoryIds?: number[],
    minPrice?: number,
    maxPrice?: number,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const orderBy = this.buildOrderBy(sort);
    const baseWhere: Prisma.ProductWhereInput = {
      isBanned: false,
      verificationStatus: VerificationStatus.APPROVED,
      storeId,
    };
    const priceFilter: Prisma.ProductWhereInput =
      minPrice !== undefined || maxPrice !== undefined
        ? {
            displayPrice: {
              ...(minPrice !== undefined ? { gte: minPrice } : {}),
              ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
            },
          }
        : {};
    const where: Prisma.ProductWhereInput = {
      ...baseWhere,
      ...(subcategoryIds && subcategoryIds.length > 0
        ? { subcategoryId: { in: subcategoryIds } }
        : {}),
      ...priceFilter,
    };
    const select = {
      id: true,
      name: true,
      displayPrice: true,
      stock: true,
      thumbnail: { select: { url: true } },
    } satisfies Prisma.ProductSelect;
    const [data, total, store] = await Promise.all([
      this.prismaService.product.findMany({
        where,
        select,
        skip,
        take: limit,
        orderBy,
      }),
      this.prismaService.product.count({ where }),
      this.prismaService.store.findUnique({
        where: { id: storeId },
        select: {
          saleEnabled: true,
          saleDiscountPercent: true,
          saleEndsAt: true,
        },
      }),
    ]);

    const saleActive =
      store?.saleEnabled &&
      store.saleDiscountPercent > 0 &&
      (!store.saleEndsAt || new Date(store.saleEndsAt) > new Date());

    const withSale = data.map((p) => ({
      ...p,
      salePrice: saleActive
        ? Math.round(
            p.displayPrice * (1 - store.saleDiscountPercent / 100) * 100,
          ) / 100
        : null,
    }));

    return {
      data: withSale,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async update(
    id: number,
    updateProductDto: UpdateProductDto,
    user: { id: string; role: string },
  ): Promise<Product> {
    const existing = await this.findOne(id);
    this.assertOwnership(existing, user);

    const { tagIds, ...data } = updateProductDto;

    const product = await this.prismaService.product.update({
      where: { id },
      data: {
        ...data,
        tags: tagIds ? { set: tagIds.map((id) => ({ id })) } : undefined,
      },
      include: this.includeRelations,
    });

    // Re-embed only when a field that feeds the embedding actually changed.
    const embeddedContentChanged =
      updateProductDto.name !== undefined ||
      updateProductDto.description !== undefined ||
      tagIds !== undefined;
    if (embeddedContentChanged) await this.submitForEmbedding(id);

    return product;
  }

  async remove(
    id: number,
    user: { id: string; role: string },
  ): Promise<Product> {
    const existing = await this.findOne(id);
    this.assertOwnership(existing, user);

    return this.prismaService.product.delete({
      where: { id },
    });
  }

  async setBanned(id: number, isBanned: boolean): Promise<Product> {
    const existing = await this.findOne(id);
    const product = await this.prismaService.product.update({
      where: { id },
      data: { isBanned },
      include: this.includeRelations,
    });

    // Notify the store owner
    const storeRecord = await this.prismaService.store.findUnique({
      where: { id: existing.storeId },
      select: { userId: true },
    });
    if (storeRecord?.userId) {
      const eventType = isBanned
        ? NOTIFICATION_EVENTS.PRODUCT_BANNED
        : NOTIFICATION_EVENTS.PRODUCT_UNBANNED;
      const title = isBanned ? 'Product banned' : 'Product unbanned';
      const message = isBanned
        ? `Your product "${existing.name}" has been banned and is no longer visible on the platform.`
        : `Your product "${existing.name}" has been unbanned and is now visible again.`;
      this.notificationService
        .notifyUser(storeRecord.userId, eventType, title, message, {
          productId: id,
        })
        .catch(() => undefined);
    }

    return product;
  }

  async verify(
    id: number,
    dto: VerifyProductDto,
    adminAction = false,
  ): Promise<Product> {
    const existing = await this.findOne(id);
    const product = await this.prismaService.product.update({
      where: { id },
      data: {
        verificationStatus: dto.status,
        verificationNote: dto.verificationNote ?? null,
        ...(adminAction ? { adminReviewed: true, aiReviewed: false } : {}),
      },
      include: this.includeRelations,
    });

    // Notify the store owner
    const storeRecord = await this.prismaService.store.findUnique({
      where: { id: existing.storeId },
      select: { userId: true },
    });
    const storeOwnerUserId = storeRecord?.userId;
    if (storeOwnerUserId) {
      const approved = dto.status === VerificationStatus.APPROVED;
      const eventType = approved
        ? NOTIFICATION_EVENTS.PRODUCT_VERIFIED
        : NOTIFICATION_EVENTS.PRODUCT_REJECTED;
      const title = approved ? 'Product approved' : 'Product rejected';
      const message = approved
        ? `Your product "${existing.name}" has been approved and is now visible on the platform.`
        : `Your product "${existing.name}" was rejected.${
            dto.verificationNote ? ` Reason: ${dto.verificationNote}` : ''
          }`;
      this.notificationService
        .notifyUser(storeOwnerUserId, eventType, title, message, {
          productId: id,
        })
        .catch(() => undefined);
    }

    // Once approved, (re)generate the embedding off the request path.
    if (dto.status === VerificationStatus.APPROVED) {
      await this.submitForEmbedding(id);
    }

    return product;
  }

  async uploadImage(
    id: number,
    file: Express.Multer.File,
    user: { id: string; role: string },
  ): Promise<Product> {
    const existing = await this.findOne(id);
    this.assertOwnership(existing, user);

    const url = `/uploads/products/${file.filename}`;

    const image = await this.prismaService.productImage.create({
      data: { url, productId: id },
    });

    return this.prismaService.product.update({
      where: { id },
      data: { thumbnailId: image.id },
      include: this.includeRelations,
    });
  }

  async aiReview(id: number, dto: AiReviewDto): Promise<{ ok: boolean }> {
    await this.findOne(id);

    if (dto.decision === AiDecision.APPROVED) {
      await this.verify(id, {
        status: VerificationStatus.APPROVED,
        verificationNote: dto.reason ?? 'Auto-approved by AI screening',
      });
      await this.prismaService.product.update({
        where: { id },
        data: {
          aiReviewed: true,
          aiReviewNote: dto.reason ?? 'Auto-approved by AI screening',
        },
      });
    } else {
      await this.verify(id, {
        status: VerificationStatus.REJECTED,
        verificationNote: dto.reason ?? 'Flagged by AI screening',
      });
      await this.prismaService.product.update({
        where: { id },
        data: {
          aiReviewed: true,
          aiReviewNote: dto.reason ?? 'Flagged by AI screening',
        },
      });
    }

    return { ok: true };
  }

  /**
   * Returns recommended products for a user.
   * - If the user has order history: find the tags on their ordered products,
   *   then return other approved products that share those tags (excluding
   *   already-ordered products), ordered by order popularity.
   * - If no order history (or no userId): return the best-selling approved
   *   products (most times ordered).
   */
  async getRecommended(
    userId: string | undefined,
    limit = 8,
  ): Promise<
    {
      id: number;
      name: string;
      displayPrice: number;
      stock: number;
      store: { id: number; name: string } | null;
      thumbnail: { url: string } | null;
      tags: { id: number; name: string }[];
    }[]
  > {
    const baseWhere: Prisma.ProductWhereInput = {
      isBanned: false,
      verificationStatus: VerificationStatus.APPROVED,
      stock: { gt: 0 },
    };

    const select = {
      id: true,
      name: true,
      displayPrice: true,
      stock: true,
      store: { select: { id: true, slug: true, name: true } },
      thumbnail: { select: { url: true } },
      tags: { select: { id: true, name: true } },
    };

    if (userId) {
      // Get all product IDs and their tags from this user's orders
      const orderedItems = await this.prismaService.orderItems.findMany({
        where: { order: { userId } },
        select: {
          productId: true,
          product: { select: { tags: { select: { id: true } } } },
        },
      });

      if (orderedItems.length > 0) {
        const orderedProductIds = [
          ...new Set(orderedItems.map((i) => i.productId)),
        ];
        const tagIds = [
          ...new Set(
            orderedItems.flatMap((i) => i.product.tags.map((t) => t.id)),
          ),
        ];

        if (tagIds.length > 0) {
          // Find products with overlapping tags, excluding already-ordered ones
          return this.prismaService.product.findMany({
            where: {
              ...baseWhere,
              id: { notIn: orderedProductIds },
              tags: { some: { id: { in: tagIds } } },
            },
            select,
            take: limit,
            orderBy: { orderItems: { _count: 'desc' } },
          });
        }

        // User has orders but no tagged products — return best sellers excluding already ordered
        return this.prismaService.product.findMany({
          where: { ...baseWhere, id: { notIn: orderedProductIds } },
          select,
          take: limit,
          orderBy: { orderItems: { _count: 'desc' } },
        });
      }
    }

    // No order history — return global best sellers
    return this.prismaService.product.findMany({
      where: baseWhere,
      select,
      take: limit,
      orderBy: { orderItems: { _count: 'desc' } },
    });
  }
}
