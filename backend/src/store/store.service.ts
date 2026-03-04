import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Store } from 'src/generated/prisma/client';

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

    return this.prismaService.store.create({
      data: createStoreDto,
      include: { user: true, statusLogs: true },
    });
  }

  findAll(): Promise<Store[]> {
    return this.prismaService.store.findMany({
      include: { user: true, statusLogs: true, products: true },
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
