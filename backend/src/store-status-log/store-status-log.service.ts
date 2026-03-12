import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateStoreStatusLogDto } from './dto/create-store-status-log.dto';
import { UpdateStoreStatusLogDto } from './dto/update-store-status-log.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { StoreStatusLog } from 'src/generated/prisma/client';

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
