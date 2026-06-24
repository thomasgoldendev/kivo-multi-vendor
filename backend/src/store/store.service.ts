import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma, Store } from 'src/generated/prisma/client';
import { StoreStatus, StoreStatusReason } from 'src/generated/prisma/enums';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';
import { NotificationService } from 'src/notification/notification.service';
import { NOTIFICATION_EVENTS } from 'src/notification/notification.events';
import { AiReviewDto, AiDecision } from 'src/common/dto/ai-review.dto';
import { StoreCustomizationDto } from 'src/common/customization/customization.dto';
import { AiRedesignDto } from './dto/ai-redesign.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { getPreset } from 'src/common/customization/presets';
import {
  clampToFreeTier,
  findViolation,
} from 'src/common/customization/limits';
import { upgradeCustomization } from 'src/common/customization/upgrade';
import { validateCustomization } from 'src/common/customization/validate';
import type {
  BannerSection,
  StoreCustomization,
} from 'src/common/customization/customization.types';
import slugify from 'slugify';

@Injectable()
export class StoreService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  /** Generate a URL-safe slug guaranteed unique across the Store table. */
  private async generateUniqueSlug(
    name: string,
    excludeId?: number,
  ): Promise<string> {
    const base =
      slugify(name, { lower: true, strict: true, trim: true }) || 'store';
    let candidate = base;
    let suffix = 1;
    // Probe until we find a free slot — appends -2, -3, ...
    while (
      await this.prismaService.store.findFirst({
        where: {
          slug: candidate,
          ...(excludeId ? { NOT: { id: excludeId } } : {}),
        },
        select: { id: true },
      })
    ) {
      suffix += 1;
      candidate = `${base}-${suffix}`;
    }
    return candidate;
  }

  /** Templates locked behind premium accounts (comma-separated env var) */
  private get premiumTemplates(): string[] {
    return (process.env.PREMIUM_TEMPLATES ?? 'DEFAULT,MODERN').split(',');
  }

  private async assertTemplateAllowed(
    userId: string,
    template?: string,
  ): Promise<void> {
    if (!template) return;
    const locked = this.premiumTemplates;
    if (!locked.includes(template)) return;
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { isPremium: true, premiumExpiresAt: true },
    });
    const isActive =
      user?.isPremium &&
      (!user.premiumExpiresAt ||
        new Date(user.premiumExpiresAt).getTime() > Date.now());
    if (!isActive) {
      throw new BadRequestException(
        `The "${template}" template is a premium feature. Upgrade your account to use it.`,
      );
    }
  }

  async create(
    createStoreDto: CreateStoreDto,
    isAdmin = false,
  ): Promise<Store> {
    if (!isAdmin) {
      await this.assertTemplateAllowed(
        createStoreDto.userId,
        createStoreDto.template,
      );

      // Enforce free-tier store limit
      const freeTierMaxStores = parseInt(
        process.env.FREE_TIER_MAX_STORES ?? '1',
        10,
      );
      const user = await this.prismaService.user.findUnique({
        where: { id: createStoreDto.userId },
        select: { isPremium: true, premiumExpiresAt: true },
      });
      const isPremiumActive =
        user?.isPremium &&
        (!user.premiumExpiresAt ||
          new Date(user.premiumExpiresAt).getTime() > Date.now());
      if (!isPremiumActive) {
        const storeCount = await this.prismaService.store.count({
          where: { userId: createStoreDto.userId },
        });
        if (storeCount >= freeTierMaxStores) {
          throw new BadRequestException(
            `Free accounts can only have up to ${freeTierMaxStores} store${freeTierMaxStores === 1 ? '' : 's'}. Upgrade to premium for unlimited stores.`,
          );
        }
      }
    }

    const existing = await this.prismaService.store.findFirst({
      where: { name: createStoreDto.name, userId: createStoreDto.userId },
    });

    if (existing) {
      throw new ConflictException('You already have a store with this name');
    }

    const slug = await this.generateUniqueSlug(createStoreDto.name);
    const customization = getPreset(
      createStoreDto.template ?? 'DEFAULT',
    ) as unknown as Prisma.InputJsonValue;

    const store = await this.prismaService.$transaction(async (tx) => {
      const createdStore = await tx.store.create({
        data: {
          ...createStoreDto,
          slug,
          customization,
          currentStatus: 'PENDING',
        },
      });

      await tx.storeStatusLog.create({
        data: {
          storeId: createdStore.id,
          status: 'PENDING',
          reason: StoreStatusReason.STORE_ACTIVATION,
          title: 'Store created',
          description: 'Initial status log created during store registration.',
        },
      });

      return tx.store.findUnique({
        where: { id: createdStore.id },
        include: { user: true, statusLogs: true, products: true },
      });
    });

    if (!store) {
      throw new NotFoundException(
        'Store was created but could not be retrieved',
      );
    }

    // Notify all admins about the new store
    this.notificationService
      .notifyAdmins(
        NOTIFICATION_EVENTS.NEW_STORE,
        'New store submitted',
        `"${store.name}" was submitted and is awaiting activation.`,
        { storeId: store.id },
      )
      .catch(() => undefined);

    // NOTE: AI verification is NOT fired here — at creation the store has no
    // logo/thumbnail yet (they are uploaded afterwards via POST /store/:id/logo
    // and /thumbnail). The client calls POST /store/:id/submit-verification once
    // uploads are done, which triggers verification with the images on disk.

    return store;
  }

  /**
   * Fires the n8n AI verification webhook for a store. Intended to be called
   * after the store's logo/thumbnail have been uploaded, so the webhook payload
   * (and the files it references) are complete.
   */
  async submitForVerification(id: number): Promise<{ ok: boolean }> {
    const store = await this.prismaService.store.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        logoUrl: true,
        thumbnailUrl: true,
      },
    });
    if (!store) {
      throw new NotFoundException(`Store with ID ${id} not found`);
    }

    const verifyWebhookUrl = process.env.N8N_VERIFY_WEBHOOK_URL;
    if (verifyWebhookUrl) {
      fetch(verifyWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.N8N_WEBHOOK_SECRET ?? '',
        },
        body: JSON.stringify({
          type: 'store',
          id: store.id,
          name: store.name,
          description: store.description,
          images: [store.logoUrl, store.thumbnailUrl].filter(Boolean),
        }),
      }).catch(() => undefined);
    }

    return { ok: true };
  }

  async changeStatus(
    id: number,
    data: {
      status: StoreStatus;
      reason?: StoreStatusReason;
      title: string;
      description?: string;
    },
    adminAction = false,
  ) {
    const storeBeforeUpdate = await this.findOne(id);

    const result = await this.prismaService.$transaction(async (tx) => {
      await tx.store.update({
        where: { id },
        data: {
          currentStatus: data.status,
          ...(adminAction ? { adminReviewed: true, aiReviewed: false } : {}),
        },
      });

      await tx.storeStatusLog.create({
        data: {
          storeId: id,
          status: data.status,
          reason: data.reason,
          title: data.title,
          description: data.description,
        },
      });

      return tx.store.findUnique({
        where: { id },
        include: { statusLogs: true },
      });
    });

    // Notify the store owner on every status change
    const storeOwnerId = storeBeforeUpdate.userId;
    const storeName = storeBeforeUpdate.name;
    if (storeOwnerId) {
      let eventType: string;
      let title: string;
      let message: string;

      if (data.status === StoreStatus.ACTIVE) {
        eventType = NOTIFICATION_EVENTS.STORE_VERIFIED;
        title = 'Store approved';
        message = `Your store "${storeName}" has been approved and is now live on the platform.`;
      } else if (data.status === StoreStatus.REJECTED) {
        eventType = NOTIFICATION_EVENTS.STORE_REJECTED;
        title = 'Store rejected';
        message = `Your store "${storeName}" was rejected.${
          data.description ? ` Reason: ${data.description}` : ''
        }`;
      } else {
        eventType = NOTIFICATION_EVENTS.STORE_STATUS_CHANGED;
        title = `Store status updated`;
        message = `Your store "${storeName}" status has changed to ${data.status}.${
          data.description ? ` ${data.description}` : ''
        }`;
      }

      this.notificationService
        .notifyUser(storeOwnerId, eventType, title, message, { storeId: id })
        .catch(() => undefined);
    }

    return result;
  }

  findAllNames(userId?: string): Promise<{ id: number; name: string }[]> {
    return this.prismaService.store.findMany({
      select: { id: true, name: true },
      where: {
        ...(userId ? { userId } : {}),
        // Sellers can only assign products to their ACTIVE stores
        ...(userId ? { currentStatus: StoreStatus.ACTIVE } : {}),
      },
    });
  }

  findAll() {
    return this.prismaService.store.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        logoUrl: true,
        userId: true,
        currentStatus: true,
        createdAt: true,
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
      },
    });
  }

  async search({
    page = 1,
    limit = 10,
    search,
  }: PaginationDto): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where: Prisma.StoreWhereInput = { currentStatus: 'ACTIVE' };
    if (search) where.name = { contains: search };
    const select = {
      id: true,
      slug: true,
      name: true,
      description: true,
      logoUrl: true,
      thumbnailUrl: true,
      currentStatus: true,
      template: true,
      saleEnabled: true,
      saleDiscountPercent: true,
      saleLabel: true,
      saleEndsAt: true,
      _count: { select: { products: true } },
    };
    const [data, total] = await Promise.all([
      this.prismaService.store.findMany({
        select,
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.store.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findAllPaginated(
    { page = 1, limit = 10, search }: PaginationDto,
    userId?: string,
    onlyActive = false,
    statusFilter?: import('src/generated/prisma/client').StoreStatus,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where: Prisma.StoreWhereInput = {};
    if (search) where.name = { contains: search };
    if (userId) where.userId = userId;
    if (statusFilter) {
      where.currentStatus = statusFilter;
    } else if (onlyActive) {
      where.currentStatus = 'ACTIVE';
    }
    const select = {
      id: true,
      slug: true,
      name: true,
      description: true,
      logoUrl: true,
      thumbnailUrl: true,
      userId: true,
      currentStatus: true,
      template: true,
      createdAt: true,
      aiReviewed: true,
      aiReviewNote: true,
      adminReviewed: true,
      saleEnabled: true,
      saleDiscountPercent: true,
      saleLabel: true,
      saleEndsAt: true,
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
    };
    const [data, total] = await Promise.all([
      this.prismaService.store.findMany({
        select,
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.store.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number): Promise<Store> {
    const store = await this.prismaService.store.findUnique({
      where: { id },
      include: { user: true, statusLogs: true, products: true },
    });

    if (!store) {
      throw new NotFoundException(`Store with ID ${id} not found`);
    }

    return store;
  }

  async findPageData(id: number): Promise<{
    id: number;
    slug: string;
    name: string;
    description: string;
    logoUrl: string | null;
    thumbnailUrl: string | null;
    template: string | null;
  }> {
    const store = await this.prismaService.store.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        logoUrl: true,
        thumbnailUrl: true,
        template: true,
      },
    });

    if (!store) {
      throw new NotFoundException(`Store with ID ${id} not found`);
    }

    return store;
  }

  async update(
    id: number,
    updateStoreDto: UpdateStoreDto,
    isAdmin = false,
  ): Promise<Store> {
    const existing = await this.findOne(id);
    if (!isAdmin) {
      await this.assertTemplateAllowed(
        existing.userId,
        updateStoreDto.template,
      );
    }

    // Regenerate slug when the store name changes.
    const data: Prisma.StoreUpdateInput = { ...updateStoreDto };
    if (updateStoreDto.name && updateStoreDto.name !== existing.name) {
      data.slug = await this.generateUniqueSlug(updateStoreDto.name, id);
    }

    return this.prismaService.store.update({
      where: { id },
      data,
      include: { user: true, statusLogs: true },
    });
  }

  async findBySlug(slug: string): Promise<Store> {
    const store = await this.prismaService.store.findUnique({
      where: { slug },
      include: { user: true, statusLogs: true, products: true },
    });
    if (!store) {
      throw new NotFoundException(`Store "${slug}" not found`);
    }
    return store;
  }

  async getCustomizationBySlug(slug: string): Promise<unknown> {
    const store = await this.prismaService.store.findUnique({
      where: { slug },
      select: { customization: true },
    });
    if (!store) {
      throw new NotFoundException(`Store "${slug}" not found`);
    }
    return store.customization;
  }

  async updateCustomization(
    id: number,
    dto: StoreCustomizationDto,
    user: { id: string; role: string },
  ): Promise<{ ok: true }> {
    const store = await this.findOne(id);
    if (user.role !== 'ADMIN' && store.userId !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to customise this store',
      );
    }

    // Premium gating — non-admin, non-premium accounts may only change
    // fields that are free-tier or that already match the current value
    // (so existing premium customizations are preserved on downgrade).
    if (user.role !== 'ADMIN') {
      const owner = await this.prismaService.user.findUnique({
        where: { id: store.userId },
        select: { isPremium: true, premiumExpiresAt: true },
      });
      const isPremiumActive =
        owner?.isPremium &&
        (!owner.premiumExpiresAt ||
          new Date(owner.premiumExpiresAt).getTime() > Date.now());
      if (!isPremiumActive) {
        const violation = findViolation(
          upgradeCustomization(store.customization),
          dto as unknown as StoreCustomization,
        );
        if (violation) {
          throw new BadRequestException(
            `Premium feature: ${violation.reason}. Upgrade to unlock.`,
          );
        }
      }
    }

    await this.prismaService.store.update({
      where: { id },
      data: { customization: dto as unknown as Prisma.InputJsonValue },
    });

    return { ok: true };
  }

  async aiRedesign(
    id: number,
    dto: AiRedesignDto,
    user: { id: string; role: string },
  ): Promise<StoreCustomization> {
    const store = await this.findOne(id);
    if (user.role !== 'ADMIN' && store.userId !== user.id) {
      throw new ForbiddenException('You do not own this store.');
    }

    const webhookUrl = process.env.N8N_REDESIGN_WEBHOOK_URL;
    if (!webhookUrl) {
      throw new BadRequestException('AI redesign service is not configured.');
    }

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: dto.prompt,
        storeName: dto.storeName ?? store.name,
        storeDescription: dto.storeDescription ?? store.description ?? '',
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new BadRequestException(
        `AI service error (${res.status}): ${body}`,
      );
    }

    let raw: unknown;
    try {
      raw = await res.json();
    } catch {
      throw new BadRequestException('AI service returned invalid JSON.');
    }

    // Migrate whatever shape the LLM returned to the current v2 schema.
    const design = upgradeCustomization(raw);

    // Reject anything that is not a valid, closed-union v2 customization, so a
    // malformed AI response surfaces as a clear error instead of corrupting the
    // store or failing opaquely on save.
    const shapeError = validateCustomization(design);
    if (shapeError) {
      throw new BadRequestException(
        `AI returned an invalid design: ${shapeError}`,
      );
    }

    // Never trust AI-provided URLs (banner image, social links).
    const bannerSection = design.sections.find(
      (s): s is BannerSection => s.type === 'banner',
    );
    if (bannerSection) {
      bannerSection.config.imageUrl = null;
    }
    design.footer.socialLinks = [];

    // Tier enforcement: a free account must receive a design it can actually
    // save, so clamp premium styling down to free-tier values. Admins and
    // premium owners keep the full styled design. Mirrors updateCustomization.
    if (user.role !== 'ADMIN') {
      const owner = await this.prismaService.user.findUnique({
        where: { id: store.userId },
        select: { isPremium: true, premiumExpiresAt: true },
      });
      const isPremiumActive =
        owner?.isPremium &&
        (!owner.premiumExpiresAt ||
          new Date(owner.premiumExpiresAt).getTime() > Date.now());
      if (!isPremiumActive) {
        return clampToFreeTier(
          design,
          upgradeCustomization(store.customization),
        );
      }
    }

    return design;
  }

  async findPageDataBySlug(slug: string): Promise<{
    id: number;
    slug: string;
    name: string;
    description: string;
    logoUrl: string | null;
    thumbnailUrl: string | null;
    template: string | null;
    saleEnabled: boolean;
    saleDiscountPercent: number;
    saleLabel: string;
    saleEndsAt: Date | null;
  }> {
    const store = await this.prismaService.store.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        logoUrl: true,
        thumbnailUrl: true,
        template: true,
        saleEnabled: true,
        saleDiscountPercent: true,
        saleLabel: true,
        saleEndsAt: true,
      },
    });
    if (!store) {
      throw new NotFoundException(`Store "${slug}" not found`);
    }
    return store;
  }

  async updateSale(
    id: number,
    dto: UpdateSaleDto,
    user: { id: string; role: string },
  ): Promise<{ ok: true }> {
    const store = await this.findOne(id);
    if (user.role !== 'ADMIN' && store.userId !== user.id) {
      throw new ForbiddenException('You do not own this store.');
    }
    await this.prismaService.store.update({
      where: { id },
      data: {
        saleEnabled: dto.saleEnabled,
        saleDiscountPercent: dto.saleDiscountPercent,
        saleLabel: dto.saleLabel,
        saleEndsAt: dto.saleEndsAt ? new Date(dto.saleEndsAt) : null,
      },
    });
    return { ok: true };
  }

  async remove(
    id: number,
    user: { id: string; role: string },
  ): Promise<{ ok: boolean }> {
    const store = await this.findOne(id);
    if (user.role !== 'ADMIN' && store.userId !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to delete this store',
      );
    }

    await this.prismaService.$transaction(async (tx) => {
      // Delete order items for products in this store
      const products = await tx.product.findMany({
        where: { storeId: id },
        select: { id: true },
      });
      const productIds = products.map((p) => p.id);
      if (productIds.length) {
        await tx.orderItems.deleteMany({
          where: { productId: { in: productIds } },
        });
      }
      // Delete orders, status logs, then products (images cascade), then store
      await tx.order.deleteMany({ where: { storeId: id } });
      await tx.storeStatusLog.deleteMany({ where: { storeId: id } });
      await tx.product.deleteMany({ where: { storeId: id } });
      await tx.store.delete({ where: { id } });
    });

    return { ok: true };
  }

  async uploadLogo(
    id: number,
    file: Express.Multer.File,
    user: { id: string; role: string },
  ): Promise<Store> {
    const store = await this.findOne(id);
    if (user.role !== 'ADMIN' && store.userId !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to upload a logo for this store',
      );
    }
    const logoUrl = `/uploads/stores/${file.filename}`;
    return this.prismaService.store.update({
      where: { id },
      data: { logoUrl },
    });
  }

  async uploadThumbnail(
    id: number,
    file: Express.Multer.File,
    user: { id: string; role: string },
  ): Promise<Store> {
    const store = await this.findOne(id);
    if (user.role !== 'ADMIN' && store.userId !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to upload a thumbnail for this store',
      );
    }
    const thumbnailUrl = `/uploads/stores/${file.filename}`;
    return this.prismaService.store.update({
      where: { id },
      data: { thumbnailUrl },
    });
  }

  /**
   * Save a banner image and return its URL. The URL is written into
   * `customization.banner.imageUrl` by the editor on save — this endpoint
   * does not mutate the Store row.
   */
  async uploadBanner(
    id: number,
    file: Express.Multer.File,
    user: { id: string; role: string },
  ): Promise<{ url: string }> {
    const store = await this.findOne(id);
    if (user.role !== 'ADMIN' && store.userId !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to upload a banner for this store',
      );
    }
    return { url: `/uploads/stores/${file.filename}` };
  }

  async aiReview(id: number, dto: AiReviewDto): Promise<{ ok: boolean }> {
    await this.findOne(id);

    if (dto.decision === AiDecision.APPROVED) {
      await this.changeStatus(id, {
        status: StoreStatus.ACTIVE,
        reason: StoreStatusReason.STORE_ACTIVATION,
        title: 'Store approved',
        description: dto.reason ?? 'Auto-approved by AI screening',
      });
      await this.prismaService.store.update({
        where: { id },
        data: {
          aiReviewed: true,
          aiReviewNote: dto.reason ?? 'Auto-approved by AI screening',
        },
      });
    } else {
      await this.changeStatus(id, {
        status: StoreStatus.REJECTED,
        reason: StoreStatusReason.OTHER,
        title: 'Store rejected',
        description: dto.reason ?? 'Flagged by AI screening',
      });
      await this.prismaService.store.update({
        where: { id },
        data: {
          aiReviewed: true,
          aiReviewNote: dto.reason ?? 'Flagged by AI screening',
        },
      });
    }

    return { ok: true };
  }
}
