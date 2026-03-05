import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { User } from 'src/generated/prisma/client';

@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) {}

  private exclude(user: User): Omit<User, 'password'> {
    const { password: _, ...rest } = user;
    return rest;
  }

  async create(createUserDto: CreateUserDto) {
    const existing = await this.prismaService.user.findUnique({
      where: { email: createUserDto.email },
    });

    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const hashed = await bcrypt.hash(createUserDto.password, 12);

    const user = await this.prismaService.user.create({
      data: { ...createUserDto, password: hashed },
    });

    return this.exclude(user);
  }

  async findAll() {
    const users = await this.prismaService.user.findMany({
      include: { stores: true, orders: true },
    });
    return users.map((u) => this.exclude(u));
  }

  async findOne(id: number) {
    const user = await this.prismaService.user.findUnique({
      where: { id },
      include: { stores: true, orders: true },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return this.exclude(user);
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    await this.findOne(id);

    const data = updateUserDto.password
      ? {
          ...updateUserDto,
          password: await bcrypt.hash(updateUserDto.password, 12),
        }
      : updateUserDto;

    const user = await this.prismaService.user.update({
      where: { id },
      data,
    });

    return this.exclude(user);
  }

  async remove(id: number) {
    await this.findOne(id);

    const user = await this.prismaService.user.delete({
      where: { id },
    });

    return this.exclude(user);
  }
}
