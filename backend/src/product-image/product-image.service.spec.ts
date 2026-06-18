import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ProductImageService } from './product-image.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  productImage: {
    create: jest.Mock;
    findMany: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
}

describe('ProductImageService', () => {
  let service: ProductImageService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = {
      productImage: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        ProductImageService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get<ProductImageService>(ProductImageService);
  });

  it('create persists the dto', async () => {
    prisma.productImage.create.mockResolvedValue({ id: 1 });
    await service.create({ url: 'u', productId: 2 } as never);
    expect(prisma.productImage.create).toHaveBeenCalledWith({
      data: { url: 'u', productId: 2 },
    });
  });

  it('findOne throws NotFoundException when missing', async () => {
    prisma.productImage.findUnique.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('update throws NotFoundException when missing', async () => {
    prisma.productImage.findUnique.mockResolvedValue(null);
    await expect(service.update(99, {} as never)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.productImage.update).not.toHaveBeenCalled();
  });

  it('remove deletes an existing image', async () => {
    prisma.productImage.findUnique.mockResolvedValue({ id: 1 });
    prisma.productImage.delete.mockResolvedValue({ id: 1 });
    await service.remove(1);
    expect(prisma.productImage.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });
});
