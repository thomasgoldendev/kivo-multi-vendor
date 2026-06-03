import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateStoreStatusLogDto } from './dto/create-store-status-log.dto';
import { UpdateStoreStatusLogDto } from './dto/update-store-status-log.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma, StoreStatusLog } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';

@Injectable()
export class StoreStatusLogService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(
    createStoreStatusLogDto: CreateStoreStatusLogDto,
  ): Promise<StoreStatusLog> {
    const { storeId, ...data } = createStoreStatusLogDto;

    return this.prismaService.storeStatusLog.create({
      data: {
        ...data,
        store: { connect: { id: storeId } },
      },
      include: { store: true },
    });
  }

  findAll(): Promise<StoreStatusLog[]> {
    return this.prismaService.storeStatusLog.findMany({
      include: { store: true },
    });
  }

  async findAllPaginated(
    { page = 1, limit = 10, search }: PaginationDto,
    userId?: string,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where: Prisma.StoreStatusLogWhereInput = {};
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { store: { name: { contains: search } } },
      ];
    }
    if (userId) where.store = { userId };
    const [data, total] = await Promise.all([
      this.prismaService.storeStatusLog.findMany({
        where,
        include: { store: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.storeStatusLog.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number): Promise<StoreStatusLog> {
    const log = await this.prismaService.storeStatusLog.findUnique({
      where: { id },
      include: { store: true },
    });

    if (!log) {
      throw new NotFoundException(`Store status log with ID ${id} not found`);
    }

    return log;
  }

  async update(
    id: number,
    updateStoreStatusLogDto: UpdateStoreStatusLogDto,
  ): Promise<StoreStatusLog> {
    await this.findOne(id);

    const { storeId, isResolved, ...data } = updateStoreStatusLogDto;

    return this.prismaService.storeStatusLog.update({
      where: { id },
      data: {
        ...data,
        ...(isResolved != null
          ? { isResolved, resolvedAt: isResolved ? new Date() : null }
          : {}),
        ...(storeId ? { store: { connect: { id: storeId } } } : {}),
      },
      include: { store: true },
    });
  }

  async remove(id: number): Promise<StoreStatusLog> {
    await this.findOne(id);

    return this.prismaService.storeStatusLog.delete({
      where: { id },
    });
  }
}
