import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { SellerApplicationService } from './seller-application.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { SellerApplicationStatus } from '../generated/prisma/client';

// fs.unlink is fire-and-forget for orphaned uploads — stub it out.
jest.mock('fs', () => ({
  unlink: jest.fn((_path: string, cb: () => void) => cb()),
}));

interface PrismaMock {
  sellerApplication: {
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  user: { update: jest.Mock };
}

describe('SellerApplicationService', () => {
  let service: SellerApplicationService;
  let prismaMock: PrismaMock;
  let notificationMock: {
    notifyAdmins: jest.Mock;
    create: jest.Mock;
  };

  beforeEach(async () => {
    prismaMock = {
      sellerApplication: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      user: { update: jest.fn() },
    };
    notificationMock = {
      notifyAdmins: jest.fn().mockResolvedValue(undefined),
      create: jest.fn().mockResolvedValue(undefined),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        SellerApplicationService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: NotificationService, useValue: notificationMock },
      ],
    }).compile();

    service = moduleRef.get<SellerApplicationService>(SellerApplicationService);
  });

  const makeFile = (filename: string): Express.Multer.File =>
    ({
      filename,
      path: `/tmp/${filename}`,
      mimetype: 'image/png',
      size: 100,
      originalname: filename,
    }) as Express.Multer.File;

  describe('create', () => {
    const baseDto = {
      fullName: 'Jane Doe',
      phoneNumber: '+216 12 345 678',
      homeAddress: '12 rue de la Paix',
      businessDescription: 'Handmade ceramics',
      websiteUrl: 'https://janedoe.shop',
    };

    it('rejects a second application from the same user', async () => {
      prismaMock.sellerApplication.findUnique.mockResolvedValueOnce({
        id: 5,
        userId: 'u1',
      });

      await expect(
        service.create('u1', baseDto, makeFile('id.png'), undefined),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prismaMock.sellerApplication.create).not.toHaveBeenCalled();
    });

    it('creates a PENDING application and notifies admins', async () => {
      prismaMock.sellerApplication.findUnique.mockResolvedValueOnce(null);
      prismaMock.sellerApplication.create.mockResolvedValueOnce({
        id: 42,
        status: SellerApplicationStatus.PENDING,
      });

      await service.create(
        'u1',
        baseDto,
        makeFile('id.png'),
        makeFile('license.pdf'),
      );

      const createCalls = prismaMock.sellerApplication.create.mock
        .calls as Array<
        [
          {
            data: { idDocumentUrl: string; businessLicenseUrl?: string };
          },
        ]
      >;
      expect(createCalls[0][0].data.idDocumentUrl).toBe(
        '/uploads/seller-documents/id.png',
      );
      expect(createCalls[0][0].data.businessLicenseUrl).toBe(
        '/uploads/seller-documents/license.pdf',
      );

      expect(notificationMock.notifyAdmins).toHaveBeenCalledTimes(1);
      const notifyCalls = notificationMock.notifyAdmins.mock.calls as Array<
        [string, string, string, { applicationId: number }]
      >;
      expect(notifyCalls[0][3]).toEqual({ applicationId: 42 });
    });

    it('omits businessLicenseUrl when no license file is uploaded', async () => {
      prismaMock.sellerApplication.findUnique.mockResolvedValueOnce(null);
      prismaMock.sellerApplication.create.mockResolvedValueOnce({ id: 1 });

      await service.create('u1', baseDto, makeFile('id.png'), undefined);

      const createCalls = prismaMock.sellerApplication.create.mock
        .calls as Array<[{ data: { businessLicenseUrl?: string } }]>;
      expect(createCalls[0][0].data.businessLicenseUrl).toBeUndefined();
    });
  });

  describe('updateStatus', () => {
    const setupExisting = () => {
      prismaMock.sellerApplication.findUnique.mockResolvedValueOnce({
        id: 1,
        userId: 'u1',
        user: { name: 'Jane', email: 'jane@example.com' },
      });
      prismaMock.sellerApplication.update.mockResolvedValueOnce({
        id: 1,
        status: SellerApplicationStatus.APPROVED,
      });
    };

    it('throws NotFoundException for an unknown application id', async () => {
      prismaMock.sellerApplication.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.updateStatus(999, { status: SellerApplicationStatus.APPROVED }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prismaMock.sellerApplication.update).not.toHaveBeenCalled();
    });

    it('promotes the applicant to SELLER on APPROVED', async () => {
      setupExisting();

      await service.updateStatus(1, {
        status: SellerApplicationStatus.APPROVED,
      });

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: 'u1' },
        data: { role: 'SELLER' },
      });
    });

    it('does NOT promote the applicant on REJECTED', async () => {
      setupExisting();

      await service.updateStatus(1, {
        status: SellerApplicationStatus.REJECTED,
        adminNote: 'Incomplete ID document',
      });

      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('does NOT promote the applicant on MORE_INFO_REQUESTED', async () => {
      setupExisting();

      await service.updateStatus(1, {
        status: SellerApplicationStatus.MORE_INFO_REQUESTED,
        adminNote: 'Please re-upload a clearer ID photo',
      });

      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('sends the matching notification message for each terminal status', async () => {
      const cases: Array<{
        status: SellerApplicationStatus;
        expectedFragment: string;
      }> = [
        {
          status: SellerApplicationStatus.APPROVED,
          expectedFragment: 'approved',
        },
        {
          status: SellerApplicationStatus.REJECTED,
          expectedFragment: 'rejected',
        },
        {
          status: SellerApplicationStatus.MORE_INFO_REQUESTED,
          expectedFragment: 'more information',
        },
      ];

      for (const { status, expectedFragment } of cases) {
        notificationMock.create.mockClear();
        prismaMock.sellerApplication.findUnique.mockResolvedValueOnce({
          id: 1,
          userId: 'u1',
          user: { name: 'Jane', email: 'jane@example.com' },
        });
        prismaMock.sellerApplication.update.mockResolvedValueOnce({
          id: 1,
          status,
        });

        await service.updateStatus(1, { status });
        await new Promise((r) => setImmediate(r));

        expect(notificationMock.create).toHaveBeenCalledTimes(1);
        const notifyCalls = notificationMock.create.mock.calls as Array<
          [{ message: string }]
        >;
        expect(notifyCalls[0][0].message.toLowerCase()).toContain(
          expectedFragment,
        );
      }
    });

    it('clears adminNote to null when none is supplied', async () => {
      setupExisting();

      await service.updateStatus(1, {
        status: SellerApplicationStatus.APPROVED,
      });

      const updateCalls = prismaMock.sellerApplication.update.mock
        .calls as Array<[{ data: { adminNote: string | null } }]>;
      expect(updateCalls[0][0].data.adminNote).toBeNull();
    });
  });
});
