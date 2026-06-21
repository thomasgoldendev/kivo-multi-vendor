import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { User } from 'src/generated/prisma/client';
import { UserRole } from 'src/generated/prisma/enums';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';
import { auth } from 'src/auth/auth';

@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const { password, role, phone, name, email, isPremium } = createUserDto;

    // Delegate to Better Auth so the password is hashed in the format it expects
    try {
      await auth.api.signUpEmail({ body: { name, email, password } });
    } catch (err: unknown) {
      const e = err as { message?: string; status?: number };
      const msg = e.message ?? '';
      if (e.status === 422 || msg.toLowerCase().includes('already')) {
        throw new ConflictException('Email is already in use');
      }
      throw err;
    }

    const user = await this.prismaService.user.findUniqueOrThrow({
      where: { email },
    });

    let premiumExpiresAt: Date | undefined;
    if (isPremium) {
      const days = parseInt(process.env.PREMIUM_DURATION_DAYS ?? '30', 10);
      premiumExpiresAt = new Date();
      premiumExpiresAt.setDate(premiumExpiresAt.getDate() + days);
    }

    // Admin-created users are pre-verified; apply role, phone and premium overrides
    return this.prismaService.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        role: (role as UserRole | undefined) ?? UserRole.CUSTOMER,
        phone: phone ?? null,
        ...(isPremium ? { isPremium: true, premiumExpiresAt } : {}),
      },
    });
  }

  async uploadAvatar(id: string, file: Express.Multer.File): Promise<User> {
    await this.findOne(id);
    return this.prismaService.user.update({
      where: { id },
      data: { image: `/uploads/users/${file.filename}` },
    });
  }

  async findAll(): Promise<User[]> {
    // No relation includes: callers only read scalar User fields (the display /
    // with-emails projections and the admin endpoints), so eagerly loading
    // every user's stores + orders was pure over-fetching.
    return this.prismaService.user.findMany();
  }

  async findAllDisplay(): Promise<
    {
      id: string;
      name: string;
      email: string;
      role: string;
      createdAt: Date;
      emailVerified: boolean;
    }[]
  > {
    const users = await this.findAll();
    return users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      emailVerified: user.emailVerified,
    }));
  }

  async findAllDisplayPaginated({
    page = 1,
    limit = 10,
    search,
  }: PaginationDto): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const where = search
      ? {
          OR: [{ name: { contains: search } }, { email: { contains: search } }],
        }
      : undefined;
    const [data, total] = await Promise.all([
      this.prismaService.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          role: true,
          isBanned: true,
          isPremium: true,
          createdAt: true,
          emailVerified: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.user.count({ where }),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string): Promise<User> {
    const user = await this.prismaService.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  /**
   * The authenticated user's own profile. A deliberate projection: it omits
   * `isBanned` and other moderation fields, exposing only what the profile UI
   * renders (identity, contact, tier, member-since).
   */
  async getProfile(id: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        phone: true,
        image: true,
        role: true,
        isPremium: true,
        premiumExpiresAt: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async findAllWithEmails(): Promise<
    { id: string; name: string; email: string }[]
  > {
    const users = await this.findAll();
    return users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
    }));
  }

  /**
   * Self-service profile update. Writes ONLY `name`/`phone`, picked explicitly
   * so privilege/identity fields (role, premium, email) cannot be escalated
   * even if they are smuggled into the payload — defence in depth behind the
   * restricted DTO at the HTTP layer.
   */
  async updateProfile(
    id: string,
    { name, phone }: { name?: string; phone?: string },
  ): Promise<User> {
    await this.findOne(id);

    const data: { name?: string; phone?: string } = {};
    if (name !== undefined) data.name = name;
    if (phone !== undefined) data.phone = phone;

    return this.prismaService.user.update({ where: { id }, data });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    await this.findOne(id);

    return this.prismaService.user.update({
      where: { id },
      data: updateUserDto,
    });
  }

  async setBanned(id: string, isBanned: boolean): Promise<User> {
    await this.findOne(id);
    return this.prismaService.user.update({
      where: { id },
      data: { isBanned },
    });
  }

  async remove(id: string): Promise<User> {
    await this.findOne(id);

    return this.prismaService.user.delete({
      where: { id },
    });
  }

  async getPremiumStatus(id: string): Promise<{
    isPremium: boolean;
    premiumExpiresAt: Date | null;
    cancelAtPeriodEnd: boolean;
    manageable: boolean;
  }> {
    const user = await this.prismaService.user.findUniqueOrThrow({
      where: { id },
      select: {
        isPremium: true,
        premiumExpiresAt: true,
        cancelAtPeriodEnd: true,
        stripeSubscriptionId: true,
      },
    });
    const isPremium =
      user.isPremium &&
      (!user.premiumExpiresAt ||
        new Date(user.premiumExpiresAt).getTime() > Date.now());
    return {
      isPremium,
      premiumExpiresAt: user.premiumExpiresAt,
      cancelAtPeriodEnd: user.cancelAtPeriodEnd ?? false,
      manageable: !!user.stripeSubscriptionId,
    };
  }
}
