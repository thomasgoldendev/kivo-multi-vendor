import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Product } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';

@Injectable()
export class ProductService {
  constructor(private readonly prismaService: PrismaService) {}

  private readonly includeRelations = {
    store: true,
    subcategory: true,
    images: true,
    tags: true,
    thumbnail: true,
  } as const;

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const { tagIds, ...data } = createProductDto;

    return this.prismaService.product.create({
      data: {
        ...data,
        tags: tagIds?.length
          ? { connect: tagIds.map((id) => ({ id })) }
          : undefined,
      },
      include: this.includeRelations,
    });
  }

  findAll() {
    return this.prismaService.product.findMany({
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
        store: { select: { id: true, name: true } },
        tags: { select: { id: true, name: true } },
        thumbnail: { select: { url: true } },
      },
    });
  }

  async findAllPaginated({
    page = 1,
    limit = 10,
  }: PaginationDto): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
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
      store: { select: { id: true, name: true } },
      tags: { select: { id: true, name: true } },
      thumbnail: { select: { url: true } },
      images: { select: { id: true, url: true } },
    };
    const [data, total] = await Promise.all([
      this.prismaService.product.findMany({
        select,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
      }),
      this.prismaService.product.count(),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.prismaService.product.findUnique({
      where: { id },
      include: this.includeRelations,
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  async findByCategory(
    categoryId: number,
    { page = 1, limit = 10 }: PaginationDto,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where = { subcategory: { categoryId } };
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
      store: { select: { id: true, name: true } },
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
        orderBy: { id: 'desc' },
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
    { page = 1, limit = 10 }: PaginationDto,
  ): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where = { subcategoryId, subcategory: { categoryId } };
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
      store: { select: { id: true, name: true } },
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
        orderBy: { id: 'desc' },
      }),
      this.prismaService.product.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async update(
    id: number,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    await this.findOne(id);

    const { tagIds, ...data } = updateProductDto;

    return this.prismaService.product.update({
      where: { id },
      data: {
        ...data,
        tags: tagIds ? { set: tagIds.map((id) => ({ id })) } : undefined,
      },
      include: this.includeRelations,
    });
  }

  async remove(id: number): Promise<Product> {
    await this.findOne(id);

    return this.prismaService.product.delete({
      where: { id },
    });
  }

  async uploadImage(id: number, file: Express.Multer.File): Promise<Product> {
    await this.findOne(id);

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
}
