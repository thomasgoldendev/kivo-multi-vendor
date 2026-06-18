import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { SubCategoryService } from './sub-category.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  subcategory: {
    findFirst: jest.Mock;
    findMany: jest.Mock;
    findUnique: jest.Mock;
    count: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
}

describe('SubCategoryService', () => {
  let service: SubCategoryService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = {
      subcategory: {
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
        SubCategoryService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get<SubCategoryService>(SubCategoryService);
  });

  describe('create', () => {
    it('throws ConflictException for a duplicate name in the same category', async () => {
      prisma.subcategory.findFirst.mockResolvedValue({ id: 1 });
      await expect(
        service.create({ name: 'Dogs', categoryId: 1 }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.subcategory.create).not.toHaveBeenCalled();
    });

    it('creates the subcategory under its category', async () => {
      prisma.subcategory.findFirst.mockResolvedValue(null);
      prisma.subcategory.create.mockResolvedValue({ id: 1 });
      await service.create({ name: 'Dogs', categoryId: 1 });
      expect(prisma.subcategory.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: { name: 'Dogs', categoryId: 1 } }),
      );
    });
  });

  describe('findAllPaginated', () => {
    it('computes pagination metadata', async () => {
      prisma.subcategory.findMany.mockResolvedValue([]);
      prisma.subcategory.count.mockResolvedValue(3);
      const res = await service.findAllPaginated({ page: 1, limit: 10 });
      expect(res.meta).toEqual({
        total: 3,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });
  });

  describe('findAllNames', () => {
    it('maps to id + name', async () => {
      prisma.subcategory.findMany.mockResolvedValue([
        { id: 1, name: 'Dogs', categoryId: 1 },
      ]);
      expect(await service.findAllNames()).toEqual([{ id: 1, name: 'Dogs' }]);
    });
  });

  describe('findOne / update / remove', () => {
    it('findOne throws NotFoundException when missing', async () => {
      prisma.subcategory.findUnique.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });

    it('update throws NotFoundException when missing', async () => {
      prisma.subcategory.findUnique.mockResolvedValue(null);
      await expect(service.update(99, { name: 'X' })).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.subcategory.update).not.toHaveBeenCalled();
    });

    it('remove deletes an existing subcategory', async () => {
      prisma.subcategory.findUnique.mockResolvedValue({ id: 1 });
      prisma.subcategory.delete.mockResolvedValue({ id: 1 });
      await service.remove(1);
      expect(prisma.subcategory.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });
});
