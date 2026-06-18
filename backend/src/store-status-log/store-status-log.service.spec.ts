import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { StoreStatusLogService } from './store-status-log.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  storeStatusLog: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    count: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
}

describe('StoreStatusLogService', () => {
  let service: StoreStatusLogService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = {
      storeStatusLog: {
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
        StoreStatusLogService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get<StoreStatusLogService>(StoreStatusLogService);
  });

  describe('create', () => {
    it('connects the log to its store', async () => {
      prisma.storeStatusLog.create.mockResolvedValue({ id: 1 });
      await service.create({
        storeId: 7,
        status: 'PENDING' as never,
        title: 'Pending',
      });
      expect(prisma.storeStatusLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title: 'Pending',
            store: { connect: { id: 7 } },
          }) as object,
        }),
      );
    });
  });

  describe('findAllPaginated', () => {
    it('scopes to the owner when a userId is given', async () => {
      prisma.storeStatusLog.findMany.mockResolvedValue([]);
      prisma.storeStatusLog.count.mockResolvedValue(0);
      await service.findAllPaginated({ page: 1, limit: 10 }, 'owner-1');
      expect(prisma.storeStatusLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { store: { userId: 'owner-1' } } }),
      );
    });

    it('builds a search filter across title and store name', async () => {
      prisma.storeStatusLog.findMany.mockResolvedValue([]);
      prisma.storeStatusLog.count.mockResolvedValue(0);
      await service.findAllPaginated({ page: 1, limit: 10, search: 'down' });
      expect(prisma.storeStatusLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { title: { contains: 'down' } },
              { store: { name: { contains: 'down' } } },
            ],
          },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when missing', async () => {
      prisma.storeStatusLog.findUnique.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('stamps resolvedAt when marking resolved', async () => {
      prisma.storeStatusLog.findUnique.mockResolvedValue({ id: 1 });
      prisma.storeStatusLog.update.mockResolvedValue({ id: 1 });
      await service.update(1, { isResolved: true });
      const calls = prisma.storeStatusLog.update.mock.calls as Array<
        [{ data: { isResolved?: boolean; resolvedAt?: Date | null } }]
      >;
      expect(calls[0][0].data.isResolved).toBe(true);
      expect(calls[0][0].data.resolvedAt).toBeInstanceOf(Date);
    });

    it('clears resolvedAt when un-resolving', async () => {
      prisma.storeStatusLog.findUnique.mockResolvedValue({ id: 1 });
      prisma.storeStatusLog.update.mockResolvedValue({ id: 1 });
      await service.update(1, { isResolved: false });
      const calls = prisma.storeStatusLog.update.mock.calls as Array<
        [{ data: { resolvedAt?: Date | null } }]
      >;
      expect(calls[0][0].data.resolvedAt).toBeNull();
    });
  });

  describe('remove', () => {
    it('throws NotFoundException when missing', async () => {
      prisma.storeStatusLog.findUnique.mockResolvedValue(null);
      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
      expect(prisma.storeStatusLog.delete).not.toHaveBeenCalled();
    });
  });
});
