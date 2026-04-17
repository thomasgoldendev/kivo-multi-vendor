import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { hashPassword } from 'better-auth/crypto';
import { randomUUID } from 'crypto';
import { buildDatabaseUrl } from '../common/database-url';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const adapter = new PrismaMariaDb(buildDatabaseUrl());
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
    await this.seedAdmin();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  private async seedAdmin() {
    const email = process.env.ADMIN_EMAIL;
    const name = process.env.ADMIN_NAME;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !name || !password) {
      this.logger.warn(
        'ADMIN_EMAIL, ADMIN_NAME, or ADMIN_PASSWORD not set — skipping admin seed',
      );
      return;
    }

    const existing = await this.user.findUnique({ where: { email } });
    if (existing) {
      this.logger.log(`Admin user (${email}) already exists — skipping`);
      return;
    }

    const userId = randomUUID();
    const now = new Date();

    await this.user.create({
      data: {
        id: userId,
        name,
        email,
        emailVerified: true,
        role: 'ADMIN',
      },
    });

    await this.account.create({
      data: {
        id: randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: await hashPassword(password),
        createdAt: now,
        updatedAt: now,
      },
    });

    this.logger.log(`Admin user (${email}) created successfully`);
  }
}
