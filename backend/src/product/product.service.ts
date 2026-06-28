import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductSaleDto } from './dto/update-product-sale.dto';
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
  SUGGESTION_MAX_ALTERNATIVES,
  SUGGESTION_WEBHOOK_TIMEOUT_MS,
} from './suggestions.constants';
import {
  parseSuggestionResponse,
  ParsedSuggestionIds,
} from './suggestions.helpers';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';
import {
  computeUnitPrice,
  isSaleActive,
  type SaleInfo,
} from 'src/common/pricing';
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

  /** Lean projection for a suggestion card (matches the frontend contract). */
  private readonly suggestionCardSelect = {
    id: true,
    name: true,
    displayPrice: true,
    stock: true,
    store: { select: { id: true, slug: true, name: true } },
    thumbnail: { select: { url: true } },
  } satisfies Prisma.ProductSelect;

  private buildOrderBy(
    sort: PaginationDto['sort'],
  ): { id: 'desc' } | { displayPrice: 'asc' } | { displayPrice: 'desc' } {
    if (sort === 'price-asc') return { displayPrice: 'asc' };
    if (sort === 'price-desc') return { displayPrice: 'desc' };
    return { id: 'desc' };
  }

  /** Batch-fetch store sale settings and attach salePrice to each product. */
  private async applySalePrices<
    T extends {
      storeId: number;
      displayPrice: number;
      saleEnabled?: boolean;
      saleDiscountPercent?: number;
      saleEndsAt?: Date | null;
    },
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
      const store = saleMap.get(p.storeId);
      const productSale: SaleInfo = {
        saleEnabled: p.saleEnabled ?? false,
        saleDiscountPercent: p.saleDiscountPercent ?? 0,
        saleEndsAt: p.saleEndsAt ?? null,
      };
      const active = isSaleActive(productSale, now) || isSaleActive(store, now);
      return {
        ...p,
        salePrice: active
          ? computeUnitPrice(p.displayPrice, productSale, store, now)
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
    storeId?: number,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const orderBy = this.buildOrderBy(sort);
    const where: Prisma.ProductWhereInput = {};
    if (search) where.name = { contains: search };
    if (storeId) where.storeId = storeId;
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
      saleEnabled: true,
      saleDiscountPercent: true,
      saleEndsAt: true,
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
        saleEnabled: true,
        saleDiscountPercent: true,
        saleEndsAt: true,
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

    // Surface the effective sale price so the product page can show a discount
    // when the owning store has an active sale (same rule as the list endpoints).
    const now = new Date();
    const withSale = {
      ...product,
      salePrice:
        isSaleActive(product, now) || isSaleActive(product.store, now)
          ? computeUnitPrice(product.displayPrice, product, product.store, now)
          : null,
    };

    return withSale;
  }

  /**
   * Cross-store suggestions for a product: a cheaper same-item "better deal"
   * (or null) and substitute alternatives. The live n8n AI workflow is tried
   * first (its output validated at serve time); on any failure — error,
   * timeout, empty, or malformed output — it defers to the deterministic
   * Prisma query, so the section is never empty on a blip.
   */
  async getSuggestions(id: number): Promise<ProductSuggestions> {
    const viewed = await this.prismaService.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        displayPrice: true,
        subcategoryId: true,
        subcategory: { select: { name: true } },
        tags: { select: { id: true, name: true } },
      },
    });
    if (!viewed) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    const live = await this.liveSuggestions(viewed);
    return live ?? this.fallbackSuggestions(viewed);
  }

  /**
   * Calls the live n8n suggestion workflow for the viewed product and validates
   * its output deterministically. Returns null — signalling the caller to fall
   * back to the Prisma query — when the webhook is unconfigured, errors, times
   * out, or returns empty / malformed output, or when nothing survives
   * validation. Otherwise returns the validated, hydrated suggestions.
   */
  private async liveSuggestions(viewed: {
    id: number;
    name: string;
    description: string;
    displayPrice: number;
    subcategory: { name: string } | null;
    tags: { name: string }[];
  }): Promise<ProductSuggestions | null> {
    const webhookUrl = process.env.N8N_SUGGEST_WEBHOOK_URL;
    if (!webhookUrl) return null;

    const raw = await this.postSuggestWebhook(webhookUrl, viewed);
    if (raw === null) return null;

    const parsed = parseSuggestionResponse(raw);
    if (!parsed) return null;
    if (parsed.betterDealId === null && parsed.alternativeIds.length === 0) {
      return null;
    }

    const validated = await this.validateLiveSuggestions(
      viewed.id,
      viewed.displayPrice,
      parsed,
    );
    if (!validated.betterDeal && validated.alternatives.length === 0) {
      return null;
    }
    return validated;
  }

  /**
   * POSTs the viewed product to the suggestion webhook (api-key header, bounded
   * by a timeout) and returns the parsed JSON body, or null on any failure
   * (non-2xx, empty body, invalid JSON, network error, or timeout abort).
   */
  private async postSuggestWebhook(
    webhookUrl: string,
    viewed: {
      id: number;
      name: string;
      description: string;
      subcategory: { name: string } | null;
      tags: { name: string }[];
      displayPrice: number;
    },
  ): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      SUGGESTION_WEBHOOK_TIMEOUT_MS,
    );
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.N8N_WEBHOOK_SECRET ?? '',
        },
        body: JSON.stringify({
          id: viewed.id,
          name: viewed.name,
          description: viewed.description,
          category: viewed.subcategory?.name ?? '',
          tags: viewed.tags.map((tag) => tag.name),
          price: viewed.displayPrice,
        }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const text = await res.text();
      if (!text.trim()) return null;
      return JSON.parse(text) as unknown;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Hydrates the workflow's returned ids into eligible suggestion cards: drops
   * any that are not approved, banned, unavailable, out of stock, the viewed
   * product, or unknown; keeps the better deal only if it is genuinely cheaper
   * than the viewed product; preserves the workflow's alternative order, capped.
   */
  private async validateLiveSuggestions(
    viewedId: number,
    viewedPrice: number,
    parsed: ParsedSuggestionIds,
  ): Promise<ProductSuggestions> {
    const candidateIds = [
      ...new Set(
        [parsed.betterDealId, ...parsed.alternativeIds].filter(
          (id): id is number => typeof id === 'number' && id !== viewedId,
        ),
      ),
    ];
    if (candidateIds.length === 0) {
      return { betterDeal: null, alternatives: [] };
    }

    const cards = await this.prismaService.product.findMany({
      where: {
        id: { in: candidateIds },
        isBanned: false,
        verificationStatus: VerificationStatus.APPROVED,
        status: ProductStatus.AVAILABLE,
        stock: { gt: 0 },
      },
      select: this.suggestionCardSelect,
    });
    const cardById = new Map(cards.map((card) => [card.id, card]));

    const dealCard =
      parsed.betterDealId !== null
        ? cardById.get(parsed.betterDealId)
        : undefined;
    const betterDeal =
      dealCard && dealCard.displayPrice < viewedPrice ? dealCard : null;

    const alternatives: SuggestionCard[] = [];
    for (const altId of parsed.alternativeIds) {
      if (alternatives.length >= SUGGESTION_MAX_ALTERNATIVES) break;
      if (betterDeal && altId === betterDeal.id) continue;
      const card = cardById.get(altId);
      if (card && !alternatives.some((added) => added.id === card.id)) {
        alternatives.push(card);
      }
    }

    return { betterDeal, alternatives };
  }

  /**
   * Deterministic Prisma suggestions for the viewed product: the cheapest
   * eligible same-subcategory listing priced below it (the "better deal", or
   * null), plus same-subcategory tag-overlap substitutes ranked by popularity.
   * Every result is eligible (approved, not banned, available, in stock) and
   * excludes the viewed product and the chosen better deal.
   */
  private async fallbackSuggestions(viewed: {
    id: number;
    displayPrice: number;
    subcategoryId: number;
    tags: { id: number }[];
  }): Promise<ProductSuggestions> {
    const eligibleSameSubcategory: Prisma.ProductWhereInput = {
      subcategoryId: viewed.subcategoryId,
      isBanned: false,
      verificationStatus: VerificationStatus.APPROVED,
      status: ProductStatus.AVAILABLE,
      stock: { gt: 0 },
    };

    const betterDeal = await this.prismaService.product.findFirst({
      where: {
        ...eligibleSameSubcategory,
        id: { not: viewed.id },
        displayPrice: { lt: viewed.displayPrice },
      },
      orderBy: [{ displayPrice: 'asc' }, { orderItems: { _count: 'desc' } }],
      select: this.suggestionCardSelect,
    });

    const excludeIds = [viewed.id, betterDeal?.id].filter(
      (value): value is number => typeof value === 'number',
    );

    const tagIds = viewed.tags.map((tag) => tag.id);
    const alternatives = tagIds.length
      ? await this.prismaService.product.findMany({
          where: {
            ...eligibleSameSubcategory,
            id: { notIn: excludeIds },
            tags: { some: { id: { in: tagIds } } },
          },
          orderBy: { orderItems: { _count: 'desc' } },
          take: SUGGESTION_MAX_ALTERNATIVES,
          select: this.suggestionCardSelect,
        })
      : [];

    return { betterDeal, alternatives };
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
      saleEnabled: true,
      saleDiscountPercent: true,
      saleEndsAt: true,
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

    const now = new Date();
    const withSale = data.map((p) => {
      const productSale: SaleInfo = {
        saleEnabled: p.saleEnabled ?? false,
        saleDiscountPercent: p.saleDiscountPercent ?? 0,
        saleEndsAt: p.saleEndsAt ?? null,
      };
      const active = isSaleActive(productSale, now) || isSaleActive(store, now);
      return {
        ...p,
        salePrice: active
          ? computeUnitPrice(p.displayPrice, productSale, store, now)
          : null,
      };
    });

    return {
      data: withSale,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Lean cards for a hand-picked set of product ids, scoped to a single store
   * so a seller can only feature their own (approved, unbanned) products. The
   * caller orders the result; this method does not preserve `ids` order.
   * Sale pricing is attached the same way as the store-cards endpoint.
   */
  async findStoreCardsByIds(
    storeId: number,
    ids: number[],
  ): Promise<
    Array<{
      id: number;
      name: string;
      displayPrice: number;
      stock: number;
      thumbnail: { url: string } | null;
      salePrice: number | null;
    }>
  > {
    if (ids.length === 0) return [];
    const select = {
      id: true,
      name: true,
      displayPrice: true,
      stock: true,
      saleEnabled: true,
      saleDiscountPercent: true,
      saleEndsAt: true,
      thumbnail: { select: { url: true } },
    } satisfies Prisma.ProductSelect;
    const [data, store] = await Promise.all([
      this.prismaService.product.findMany({
        where: {
          isBanned: false,
          verificationStatus: VerificationStatus.APPROVED,
          storeId,
          id: { in: ids },
        },
        select,
        take: ids.length,
      }),
      this.prismaService.store.findUnique({
        where: { id: storeId },
        select: {
          saleEnabled: true,
          saleDiscountPercent: true,
          saleEndsAt: true,
        },
      }),
    ]);

    const now = new Date();
    return data.map((p) => {
      const productSale: SaleInfo = {
        saleEnabled: p.saleEnabled ?? false,
        saleDiscountPercent: p.saleDiscountPercent ?? 0,
        saleEndsAt: p.saleEndsAt ?? null,
      };
      const active = isSaleActive(productSale, now) || isSaleActive(store, now);
      return {
        ...p,
        salePrice: active
          ? computeUnitPrice(p.displayPrice, productSale, store, now)
          : null,
      };
    });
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

    return product;
  }

  /**
   * Set or clear a single product's sale. Only the owning store's seller or an
   * administrator may change it. The effective price is then the better of this
   * product sale and any store-wide sale (see computeUnitPrice).
   */
  async setSale(
    id: number,
    dto: UpdateProductSaleDto,
    user: { id: string; role: string },
  ): Promise<{ ok: true }> {
    const existing = await this.findOne(id);
    this.assertOwnership(existing, user);

    await this.prismaService.product.update({
      where: { id },
      data: {
        saleEnabled: dto.saleEnabled,
        saleDiscountPercent: dto.saleDiscountPercent,
        saleEndsAt: dto.saleEndsAt ? new Date(dto.saleEndsAt) : null,
      },
    });

    return { ok: true };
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
