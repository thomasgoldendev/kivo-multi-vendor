import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Category } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';

@Injectable()
export class CategoryService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    const existing = await this.prismaService.category.findFirst({
      where: { name: createCategoryDto.name },
    });

    if (existing) {
      throw new ConflictException('Category with this name already exists');
    }

    return this.prismaService.category.create({
      data: {
        name: createCategoryDto.name,
        subcategories: createCategoryDto.subcategories?.length
          ? { create: createCategoryDto.subcategories }
          : undefined,
      },
      include: { subcategories: true },
    });
  }

  findAll() {
    return this.prismaService.category.findMany({
      include: { subcategories: true },
    });
  }

  async findAllPaginated({
    page = 1,
    limit = 10,
    search,
  }: PaginationDto): Promise<PaginatedResult<Category>> {
    const skip = (page - 1) * limit;
    const where = search ? { name: { contains: search } } : undefined;
    const [data, total] = await Promise.all([
      this.prismaService.category.findMany({
        where,
        include: { subcategories: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.category.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findAllNamesAndSubcategoriesNames(): Promise<
    {
      id: number;
      name: string;
      subcategories: { id: number; name: string }[];
    }[]
  > {
    const categories = await this.findAll();
    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      subcategories: category.subcategories.map((sub) => ({
        id: sub.id,
        name: sub.name,
      })),
    }));
  }

  async findAllNames(): Promise<{ id: number; name: string }[]> {
    const categories = await this.findAll();
    return categories.map((category) => ({
      id: category.id,
      name: category.name,
    }));
  }

  async findOne(id: number): Promise<Category> {
    const category = await this.prismaService.category.findUnique({
      where: { id },
      include: { subcategories: true },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    return category;
  }

  async update(
    id: number,
    updateCategoryDto: UpdateCategoryDto,
  ): Promise<Category> {
    await this.findOne(id);

    const { subcategories, ...data } = updateCategoryDto;

    return this.prismaService.category.update({
      where: { id },
      data: {
        ...data,
        subcategories: subcategories?.length
          ? { create: subcategories }
          : undefined,
      },
      include: { subcategories: true },
    });
  }

  async remove(id: number): Promise<Category> {
    await this.findOne(id);

    return this.prismaService.category.delete({
      where: { id },
    });
  }
}
