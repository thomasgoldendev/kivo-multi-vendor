import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateSubCategoryDto } from './dto/create-sub-category.dto';
import { UpdateSubCategoryDto } from './dto/update-sub-category.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Subcategory } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';

@Injectable()
export class SubCategoryService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(
    createSubCategoryDto: CreateSubCategoryDto,
  ): Promise<Subcategory> {
    const existing = await this.prismaService.subcategory.findFirst({
      where: {
        name: createSubCategoryDto.name,
        categoryId: createSubCategoryDto.categoryId,
      },
    });

    if (existing) {
      throw new ConflictException(
        'Subcategory with this name already exists in this category',
      );
    }

    return this.prismaService.subcategory.create({
      data: {
        name: createSubCategoryDto.name,
        categoryId: createSubCategoryDto.categoryId,
      },
      include: { category: true, products: true },
    });
  }

  findAll() {
    return this.prismaService.subcategory.findMany({
      select: {
        id: true,
        name: true,
        categoryId: true,
        createdAt: true,
        category: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAllPaginated({
    page = 1,
    limit = 10,
    search,
  }: PaginationDto): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where = search ? { name: { contains: search } } : undefined;
    const select = {
      id: true,
      name: true,
      categoryId: true,
      createdAt: true,
      category: { select: { id: true, name: true } },
    };
    const [data, total] = await Promise.all([
      this.prismaService.subcategory.findMany({
        where,
        select,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.subcategory.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findAllNames(): Promise<{ id: number; name: string }[]> {
    const subcategories = await this.findAll();
    return subcategories.map((subcategory) => ({
      id: subcategory.id,
      name: subcategory.name,
    }));
  }

  async findOne(id: number): Promise<Subcategory> {
    const subcategory = await this.prismaService.subcategory.findUnique({
      where: { id },
      include: { category: true, products: true },
    });

    if (!subcategory) {
      throw new NotFoundException(`Subcategory with ID ${id} not found`);
    }

    return subcategory;
  }

  async update(
    id: number,
    updateSubCategoryDto: UpdateSubCategoryDto,
  ): Promise<Subcategory> {
    await this.findOne(id);

    return this.prismaService.subcategory.update({
      where: { id },
      data: updateSubCategoryDto,
      include: { category: true, products: true },
    });
  }

  async remove(id: number): Promise<Subcategory> {
    await this.findOne(id);

    return this.prismaService.subcategory.delete({
      where: { id },
    });
  }
}
