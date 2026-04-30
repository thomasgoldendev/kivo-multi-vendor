import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Store } from 'src/generated/prisma/client';
import { StoreStatus, StoreStatusReason } from 'src/generated/prisma/enums';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';
import { NotificationService } from 'src/notification/notification.service';
import { NOTIFICATION_EVENTS } from 'src/notification/notification.events';

@Injectable()
export class StoreService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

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
    }

    const existing = await this.prismaService.store.findFirst({
      where: { name: createStoreDto.name, userId: createStoreDto.userId },
    });

    if (existing) {
      throw new ConflictException('You already have a store with this name');
    }

    const store = await this.prismaService.$transaction(async (tx) => {
      const createdStore = await tx.store.create({
        data: {
          ...createStoreDto,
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

    return store;
  }

  async changeStatus(
    id: number,
    data: {
      status: StoreStatus;
      reason?: StoreStatusReason;
      title: string;
      description?: string;
    },
  ) {
    const storeBeforeUpdate = await this.findOne(id);

    const result = await this.prismaService.$transaction(async (tx) => {
      await tx.store.update({
        where: { id },
        data: { currentStatus: data.status },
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

    // Notify the store owner if status is ACTIVE (approved) or REJECTED
    const storeOwnerId = (storeBeforeUpdate as any)?.userId;
    if (storeOwnerId) {
      if (data.status === StoreStatus.ACTIVE) {
        this.notificationService
          .notifyUser(
            storeOwnerId,
            NOTIFICATION_EVENTS.STORE_VERIFIED,
            'Store approved',
            `Your store "${(storeBeforeUpdate as any).name}" has been approved and is now live on the platform.`,
            { storeId: id },
          )
          .catch(() => undefined);
      } else if (data.status === StoreStatus.REJECTED) {
        this.notificationService
          .notifyUser(
            storeOwnerId,
            NOTIFICATION_EVENTS.STORE_REJECTED,
            'Store rejected',
            `Your store "${(storeBeforeUpdate as any).name}" was rejected.${
              data.description ? ` Reason: ${data.description}` : ''
            }`,
            { storeId: id },
          )
          .catch(() => undefined);
      }
    }

    return result;
  }

  findAllNames(userId?: string): Promise<{ id: number; name: string }[]> {
    return this.prismaService.store.findMany({
      select: { id: true, name: true },
      ...(userId ? { where: { userId } } : {}),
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
    const where: any = { currentStatus: 'ACTIVE' };
    if (search) where.name = { contains: search };
    const select = {
      id: true,
      name: true,
      description: true,
      logoUrl: true,
      thumbnailUrl: true,
      currentStatus: true,
      template: true,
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
    const where: any = {};
    if (search) where.name = { contains: search };
    if (userId) where.userId = userId;
    if (statusFilter) {
      where.currentStatus = statusFilter;
    } else if (onlyActive) {
      where.currentStatus = 'ACTIVE';
    }
    const select = {
      id: true,
      name: true,
      description: true,
      logoUrl: true,
      thumbnailUrl: true,
      userId: true,
      currentStatus: true,
      template: true,
      createdAt: true,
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

    return this.prismaService.store.update({
      where: { id },
      data: updateStoreDto,
      include: { user: true, statusLogs: true },
    });
  }

  async remove(id: number): Promise<Store> {
    await this.findOne(id);

    return this.prismaService.store.delete({
      where: { id },
    });
  }

  async uploadLogo(id: number, file: Express.Multer.File): Promise<Store> {
    await this.findOne(id);
    const logoUrl = `/uploads/stores/${file.filename}`;
    return this.prismaService.store.update({
      where: { id },
      data: { logoUrl },
    });
  }

  async uploadThumbnail(id: number, file: Express.Multer.File): Promise<Store> {
    await this.findOne(id);
    const thumbnailUrl = `/uploads/stores/${file.filename}`;
    return this.prismaService.store.update({
      where: { id },
      data: { thumbnailUrl },
    });
  }
}
