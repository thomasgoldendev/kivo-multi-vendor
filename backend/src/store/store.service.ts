import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Store } from 'src/generated/prisma/client';
import { StoreStatusReason } from 'src/generated/prisma/enums';

@Injectable()
export class StoreService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createStoreDto: CreateStoreDto): Promise<Store> {
    const existing = await this.prismaService.store.findFirst({
      where: { name: createStoreDto.name, userId: createStoreDto.userId },
    });

    if (existing) {
      throw new ConflictException('You already have a store with this name');
    }

    const store = await this.prismaService.$transaction(async (tx) => {
      const createdStore = await tx.store.create({
        data: createStoreDto,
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

    return store;
  }

  findAllNames(): Promise<{ id: number; name: string }[]> {
    return this.prismaService.store.findMany({
      select: { id: true, name: true },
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

  async update(id: number, updateStoreDto: UpdateStoreDto): Promise<Store> {
    await this.findOne(id);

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
}
