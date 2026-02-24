import { ConflictException, Injectable } from '@nestjs/common';
import { CreateProductTagDto } from './dto/create-product-tag.dto';
import { UpdateProductTagDto } from './dto/update-product-tag.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProductTag } from 'src/generated/prisma/client';

@Injectable()
export class ProductTagService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createProductTagDto: CreateProductTagDto): Promise<ProductTag> {
    const existingProductTag = await this.prismaService.productTag.findFirst({
      where: {
        name: createProductTagDto.name,
      },
    });

    if (existingProductTag) {
      throw new ConflictException('Product tag with this name already exists');
    }

    return this.prismaService.productTag.create({
      data: createProductTagDto,
    });
  }

  findAll(): Promise<ProductTag[]> {
    return this.prismaService.productTag.findMany();
  }

  async findOne(id: number): Promise<ProductTag> {
    const productTag = await this.prismaService.productTag.findUnique({
      where: {
        id: id,
      },
    });

    if (!productTag) {
      throw new ConflictException(`Product tag with ID ${id} not found`);
    }

    return productTag;
  }

  update(id: number, updateProductTagDto: UpdateProductTagDto) {
    return this.prismaService.productTag.update({
      where: {
        id: id,
      },
      data: updateProductTagDto,
    });
  }

  remove(id: number) {
    return this.prismaService.productTag.delete({
      where: {
        id: id,
      },
    });
  }
}
