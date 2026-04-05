import { Injectable, NotFoundException } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { randomUUID } from 'crypto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { User } from 'src/generated/prisma/client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PaginatedResult } from 'src/common/interfaces/paginated-result.interface';

@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const { password, role, phone, ...rest } = createUserDto;
    const userId = randomUUID();
    const hashedPassword = await hash(password, 10);
    const now = new Date();

    return this.prismaService.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          id: userId,
          name: rest.name,
          email: rest.email,
          phone: phone ?? null,
          emailVerified: true,
          role: (role as any) ?? 'CUSTOMER',
          createdAt: now,
          updatedAt: now,
        },
      });

      await tx.account.create({
        data: {
          id: randomUUID(),
          accountId: userId,
          providerId: 'credential',
          userId,
          password: hashedPassword,
          createdAt: now,
          updatedAt: now,
        },
      });

      return user;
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
    return this.prismaService.user.findMany({
      include: { stores: true, orders: true },
    });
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
  }: PaginationDto): Promise<PaginatedResult<any>> {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prismaService.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          role: true,
          createdAt: true,
          emailVerified: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.user.count(),
    ]);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string): Promise<User> {
    const user = await this.prismaService.user.findUnique({
      where: { id },
      include: { stores: true, orders: true },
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

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    await this.findOne(id);

    return this.prismaService.user.update({
      where: { id },
      data: updateUserDto,
    });
  }

  async remove(id: string): Promise<User> {
    await this.findOne(id);

    return this.prismaService.user.delete({
      where: { id },
    });
  }
}
