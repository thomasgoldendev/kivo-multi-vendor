import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProductImage } from 'src/generated/prisma/client';

@Injectable()
export class ProductImageService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(
    createProductImageDto: CreateProductImageDto,
  ): Promise<ProductImage> {
    return this.prismaService.productImage.create({
      data: createProductImageDto,
    });
  }

  findAll(): Promise<ProductImage[]> {
    return this.prismaService.productImage.findMany({
      include: { product: true },
    });
  }

  async findOne(id: number): Promise<ProductImage> {
    const image = await this.prismaService.productImage.findUnique({
      where: { id },
      include: { product: true },
    });

    if (!image) {
      throw new NotFoundException(`Product image with ID ${id} not found`);
    }

    return image;
  }

  async update(
    id: number,
    updateProductImageDto: UpdateProductImageDto,
  ): Promise<ProductImage> {
    await this.findOne(id);

    return this.prismaService.productImage.update({
      where: { id },
      data: updateProductImageDto,
    });
  }

  async remove(id: number): Promise<ProductImage> {
    await this.findOne(id);

    return this.prismaService.productImage.delete({
      where: { id },
    });
  }
}
