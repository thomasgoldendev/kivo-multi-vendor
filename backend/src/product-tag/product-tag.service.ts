import { ConflictException, Injectable } from '@nestjs/common';
import { CreateProductTagDto } from './dto/create-product-tag.dto';
import { UpdateProductTagDto } from './dto/update-product-tag.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProductTag } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';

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

  async findAllPaginated({
    page = 1,
    limit = 10,
    search,
  }: PaginationDto): Promise<PaginatedResult<ProductTag>> {
    const skip = (page - 1) * limit;
    const where = search ? { name: { contains: search } } : undefined;
    const [data, total] = await Promise.all([
      this.prismaService.productTag.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
      }),
      this.prismaService.productTag.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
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
