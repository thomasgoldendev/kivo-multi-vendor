import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Product } from 'src/generated/prisma/client';

@Injectable()
export class ProductService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const { tagIds, ...data } = createProductDto;

    return this.prismaService.product.create({
      data: {
        ...data,
        tags: tagIds?.length
          ? { connect: tagIds.map((id) => ({ id })) }
          : undefined,
      },
      include: { subcategory: true, images: true, tags: true, thumbnail: true },
    });
  }

  findAll(): Promise<Product[]> {
    return this.prismaService.product.findMany({
      include: { subcategory: true, images: true, tags: true, thumbnail: true },
    });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.prismaService.product.findUnique({
      where: { id },
      include: { subcategory: true, images: true, tags: true, thumbnail: true },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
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
      include: { subcategory: true, images: true, tags: true, thumbnail: true },
    });
  }

  async remove(id: number): Promise<Product> {
    await this.findOne(id);

    return this.prismaService.product.delete({
      where: { id },
    });
  }
}
