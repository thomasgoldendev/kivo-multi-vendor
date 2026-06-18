import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoryService } from './category.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  category: {
    findFirst: jest.Mock;
    findMany: jest.Mock;
    findUnique: jest.Mock;
    count: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
}

describe('CategoryService', () => {
  let service: CategoryService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = {
      category: {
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
        CategoryService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get<CategoryService>(CategoryService);
  });

  describe('create', () => {
    it('throws ConflictException when the name already exists', async () => {
      prisma.category.findFirst.mockResolvedValue({ id: 1, name: 'Pets' });
      await expect(service.create({ name: 'Pets' })).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.category.create).not.toHaveBeenCalled();
    });

    it('creates a category with no subcategories', async () => {
      prisma.category.findFirst.mockResolvedValue(null);
      prisma.category.create.mockResolvedValue({ id: 1, name: 'Pets' });
      await service.create({ name: 'Pets' });
      expect(prisma.category.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { name: 'Pets', subcategories: undefined },
        }),
      );
    });

    it('nests subcategories when provided', async () => {
      prisma.category.findFirst.mockResolvedValue(null);
      prisma.category.create.mockResolvedValue({ id: 1 });
      await service.create({ name: 'Pets', subcategories: [{ name: 'Dogs' }] });
      expect(prisma.category.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            name: 'Pets',
            subcategories: { create: [{ name: 'Dogs' }] },
          },
        }),
      );
    });
  });

  describe('findAllPaginated', () => {
    it('computes skip/take and totalPages', async () => {
      prisma.category.findMany.mockResolvedValue([]);
      prisma.category.count.mockResolvedValue(25);
      const res = await service.findAllPaginated({ page: 2, limit: 10 });
      expect(prisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 }),
      );
      expect(res.meta).toEqual({
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3,
      });
    });

    it('filters by search when provided', async () => {
      prisma.category.findMany.mockResolvedValue([]);
      prisma.category.count.mockResolvedValue(0);
      await service.findAllPaginated({ page: 1, limit: 10, search: 'dog' });
      expect(prisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { name: { contains: 'dog' } } }),
      );
    });
  });

  describe('name projections', () => {
    beforeEach(() => {
      prisma.category.findMany.mockResolvedValue([
        { id: 1, name: 'Pets', subcategories: [{ id: 2, name: 'Dogs' }] },
      ]);
    });

    it('findAllNames returns id + name only', async () => {
      expect(await service.findAllNames()).toEqual([{ id: 1, name: 'Pets' }]);
    });

    it('findAllNamesAndSubcategoriesNames includes nested names', async () => {
      expect(await service.findAllNamesAndSubcategoriesNames()).toEqual([
        { id: 1, name: 'Pets', subcategories: [{ id: 2, name: 'Dogs' }] },
      ]);
    });
  });

  describe('findOne', () => {
    it('returns the category when found', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1, name: 'Pets' });
      await expect(service.findOne(1)).resolves.toMatchObject({ id: 1 });
    });

    it('throws NotFoundException when missing', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the category is missing', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      await expect(service.update(99, { name: 'X' })).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.category.update).not.toHaveBeenCalled();
    });

    it('updates and appends new subcategories', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1 });
      prisma.category.update.mockResolvedValue({ id: 1, name: 'X' });
      await service.update(1, { name: 'X', subcategories: [{ name: 'New' }] });
      expect(prisma.category.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: { name: 'X', subcategories: { create: [{ name: 'New' }] } },
        }),
      );
    });
  });

  describe('remove', () => {
    it('throws NotFoundException when missing', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('deletes when present', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1 });
      prisma.category.delete.mockResolvedValue({ id: 1 });
      await service.remove(1);
      expect(prisma.category.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
