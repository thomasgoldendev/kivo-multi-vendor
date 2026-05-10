import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { NotificationService } from 'src/notification/notification.service';
import {
  NotificationEvent,
  NOTIFICATION_EVENTS,
} from 'src/notification/notification.events';
import { Prisma, SellerApplicationStatus } from 'src/generated/prisma/client';
import { CreateSellerApplicationDto } from './dto/create-seller-application.dto';
import { UpdateSellerApplicationStatusDto } from './dto/update-seller-application-status.dto';
import * as fs from 'fs';

@Injectable()
export class SellerApplicationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  private readonly select = {
    id: true,
    status: true,
    fullName: true,
    phoneNumber: true,
    homeAddress: true,
    businessDescription: true,
    websiteUrl: true,
    idDocumentUrl: true,
    businessLicenseUrl: true,
    adminNote: true,
    createdAt: true,
    updatedAt: true,
    user: { select: { id: true, name: true, email: true } },
  };

  async create(
    userId: string,
    dto: CreateSellerApplicationDto,
    idDocumentFile: Express.Multer.File,
    businessLicenseFile: Express.Multer.File | undefined,
  ) {
    // Must not already have an application
    const existing = await this.prisma.sellerApplication.findUnique({
      where: { userId },
    });
    if (existing) {
      // Clean up newly uploaded files since we won't use them
      this.cleanupFile(idDocumentFile?.path);
      this.cleanupFile(businessLicenseFile?.path);
      throw new ConflictException(
        'You already have a seller application on file.',
      );
    }

    const idDocumentUrl = `/uploads/seller-documents/${idDocumentFile.filename}`;
    const businessLicenseUrl = businessLicenseFile
      ? `/uploads/seller-documents/${businessLicenseFile.filename}`
      : undefined;

    const application = await this.prisma.sellerApplication.create({
      data: {
        userId,
        fullName: dto.fullName,
        phoneNumber: dto.phoneNumber,
        homeAddress: dto.homeAddress,
        businessDescription: dto.businessDescription,
        websiteUrl: dto.websiteUrl,
        idDocumentUrl,
        businessLicenseUrl,
      },
      select: this.select,
    });

    // Notify all admins
    this.notificationService
      .notifyAdmins(
        NOTIFICATION_EVENTS.NEW_SELLER_APPLICATION,
        'New seller application',
        `${dto.fullName} submitted a seller application.`,
        { applicationId: application.id },
      )
      .catch(() => undefined);

    return application;
  }

  async findMy(userId: string) {
    return this.prisma.sellerApplication.findUnique({
      where: { userId },
      select: this.select,
    });
  }

  async findAll(
    page = 1,
    limit = 20,
    status?: SellerApplicationStatus,
    search?: string,
  ) {
    const skip = (page - 1) * limit;
    const where: Prisma.SellerApplicationWhereInput = status ? { status } : {};
    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { user: { name: { contains: search } } },
        { user: { email: { contains: search } } },
      ];
    }
    const [data, total] = await Promise.all([
      this.prisma.sellerApplication.findMany({
        where,
        select: this.select,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.sellerApplication.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async updateStatus(id: number, dto: UpdateSellerApplicationStatusDto) {
    const application = await this.prisma.sellerApplication.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        user: { select: { name: true, email: true } },
      },
    });
    if (!application) throw new NotFoundException('Application not found');

    const updated = await this.prisma.sellerApplication.update({
      where: { id },
      data: {
        status: dto.status,
        adminNote: dto.adminNote ?? null,
      },
      select: this.select,
    });

    // If approved → promote user to SELLER role
    if (dto.status === SellerApplicationStatus.APPROVED) {
      await this.prisma.user.update({
        where: { id: application.userId },
        data: { role: 'SELLER' },
      });
    }

    // Notify the applicant
    const eventMap: Record<SellerApplicationStatus, string> = {
      APPROVED: NOTIFICATION_EVENTS.SELLER_APPLICATION_APPROVED,
      REJECTED: NOTIFICATION_EVENTS.SELLER_APPLICATION_REJECTED,
      MORE_INFO_REQUESTED: NOTIFICATION_EVENTS.SELLER_APPLICATION_MORE_INFO,
      PENDING: NOTIFICATION_EVENTS.NEW_SELLER_APPLICATION,
    };

    const messageMap: Record<SellerApplicationStatus, string> = {
      APPROVED:
        'Your seller application has been approved! You are now a seller.',
      REJECTED: `Your seller application was rejected.${dto.adminNote ? ` Reason: ${dto.adminNote}` : ''}`,
      MORE_INFO_REQUESTED: `The admin needs more information for your application.${dto.adminNote ? ` Note: ${dto.adminNote}` : ''}`,
      PENDING: 'Your application is pending review.',
    };

    this.notificationService
      .create(
        new NotificationEvent(
          application.userId,
          eventMap[dto.status],
          'Seller Application Update',
          messageMap[dto.status],
          { applicationId: id },
        ),
      )
      .catch(() => undefined);

    return updated;
  }

  private cleanupFile(filePath: string | undefined) {
    if (filePath) {
      fs.unlink(filePath, () => undefined);
    }
  }
}
