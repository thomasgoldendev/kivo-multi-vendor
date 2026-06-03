import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Delete,
  Body,
  Query,
  UploadedFile,
  UseInterceptors,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { multerStorage } from 'src/common/multer/multer.config';
import { AuthGuard } from 'src/auth/auth.guard';
import { CurrentUser } from 'src/auth/current-user.decorator';
import type { AuthUser } from 'src/common/auth-user';

@ApiTags('Users')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @ApiOperation({ summary: 'Create a user' })
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  findAll() {
    return this.userService.findAll();
  }

  @Get('users-with-emails')
  @ApiOperation({ summary: 'Get all users with their emails' })
  findAllWithEmails() {
    return this.userService.findAllWithEmails();
  }

  @Get('display')
  @ApiOperation({
    summary: 'Get all users for display',
    description:
      'Returns paginated id, name, email, role and createdAt for each user without related stores and orders',
  })
  findAllDisplay(@Query() pagination: PaginationDto) {
    return this.userService.findAllDisplayPaginated(pagination);
  }

  @Post('upgrade-premium')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Upgrade current user to premium' })
  async upgradePremium(@CurrentUser() user: AuthUser) {
    const days = parseInt(process.env.PREMIUM_DURATION_DAYS ?? '30', 10);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);
    return this.userService.update(user.id, {
      isPremium: true,
      premiumExpiresAt: expiresAt,
    });
  }

  @Get('premium-status')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Get premium status of the authenticated user' })
  async getPremiumStatus(@CurrentUser() user: AuthUser) {
    return this.userService.getPremiumStatus(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a user by ID' })
  @ApiParam({ name: 'id', type: String })
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a user' })
  @ApiParam({ name: 'id', type: String })
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(id, updateUserDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a user' })
  @ApiParam({ name: 'id', type: String })
  remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }

  @Patch(':id/ban')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Ban a user (Admin only)' })
  @ApiParam({ name: 'id', type: String })
  ban(@Param('id') id: string) {
    return this.userService.setBanned(id, true);
  }

  @Patch(':id/unban')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Unban a user (Admin only)' })
  @ApiParam({ name: 'id', type: String })
  unban(@Param('id') id: string) {
    return this.userService.setBanned(id, false);
  }

  @Post(':id/avatar')
  @ApiOperation({ summary: 'Upload user avatar' })
  @ApiParam({ name: 'id', type: String })
  @UseInterceptors(
    FileInterceptor(
      'file',
      multerStorage(`${process.env.UPLOAD_DIR ?? './uploads'}/users`),
    ),
  )
  uploadAvatar(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.userService.uploadAvatar(id, file);
  }
}
