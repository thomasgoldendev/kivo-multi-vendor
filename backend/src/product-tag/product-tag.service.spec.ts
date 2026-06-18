import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { ProductTagService } from './product-tag.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  productTag: {
    findFirst: jest.Mock;
    findMany: jest.Mock;
    findUnique: jest.Mock;
    count: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
}

describe('ProductTagService', () => {
  let service: ProductTagService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = {
      productTag: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        ProductTagService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get<ProductTagService>(ProductTagService);
  });

  describe('create', () => {
    it('throws ConflictException when the tag already exists', async () => {
      prisma.productTag.findFirst.mockResolvedValue({ id: 1, name: 'Grain' });
      await expect(service.create({ name: 'Grain' })).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.productTag.create).not.toHaveBeenCalled();
    });

    it('creates the tag when the name is free', async () => {
      prisma.productTag.findFirst.mockResolvedValue(null);
      prisma.productTag.create.mockResolvedValue({ id: 1, name: 'Grain' });
      await service.create({ name: 'Grain' });
      expect(prisma.productTag.create).toHaveBeenCalledWith({
        data: { name: 'Grain' },
      });
    });
  });

  describe('findAllPaginated', () => {
    it('computes skip/take and totalPages', async () => {
      prisma.productTag.findMany.mockResolvedValue([]);
      prisma.productTag.count.mockResolvedValue(5);
      const res = await service.findAllPaginated({ page: 1, limit: 2 });
      expect(prisma.productTag.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 2 }),
      );
      expect(res.meta.totalPages).toBe(3);
    });
  });

  describe('findOne', () => {
    it('returns the tag when found', async () => {
      prisma.productTag.findUnique.mockResolvedValue({ id: 1 });
      await expect(service.findOne(1)).resolves.toMatchObject({ id: 1 });
    });

    it('throws when not found', async () => {
      prisma.productTag.findUnique.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(ConflictException);
    });
  });

  describe('update / remove', () => {
    it('updates by id', async () => {
      prisma.productTag.update.mockResolvedValue({ id: 1 });
      await service.update(1, { name: 'New' });
      expect(prisma.productTag.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'New' },
      });
    });

    it('removes by id', async () => {
      prisma.productTag.delete.mockResolvedValue({ id: 1 });
      await service.remove(1);
      expect(prisma.productTag.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });
});
