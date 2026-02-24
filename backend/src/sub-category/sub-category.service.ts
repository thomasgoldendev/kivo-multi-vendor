import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateSubCategoryDto } from './dto/create-sub-category.dto';
import { UpdateSubCategoryDto } from './dto/update-sub-category.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Subcategory } from 'src/generated/prisma/client';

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
        products: createSubCategoryDto.products?.length
          ? { create: createSubCategoryDto.products }
          : undefined,
      },
      include: { category: true, products: true },
    });
  }

  findAll(): Promise<Subcategory[]> {
    return this.prismaService.subcategory.findMany({
      include: { category: true, products: true },
    });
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

    const { products, ...data } = updateSubCategoryDto;

    return this.prismaService.subcategory.update({
      where: { id },
      data: {
        ...data,
        products: products?.length ? { create: products } : undefined,
      },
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
