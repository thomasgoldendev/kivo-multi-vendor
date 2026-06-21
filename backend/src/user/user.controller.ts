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
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { multerStorage } from 'src/common/multer/multer.config';
import { CurrentUser } from 'src/auth/current-user.decorator';
import { Roles } from 'src/auth/roles.decorator';
import type { AuthUser } from 'src/common/auth-user';

@ApiTags('Users')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Create a user' })
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get all users' })
  findAll() {
    return this.userService.findAll();
  }

  @Get('users-with-emails')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get all users with their emails' })
  findAllWithEmails() {
    return this.userService.findAllWithEmails();
  }

  @Get('display')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Get all users for display',
    description:
      'Returns paginated id, name, email, role and createdAt for each user without related stores and orders',
  })
  findAllDisplay(@Query() pagination: PaginationDto) {
    return this.userService.findAllDisplayPaginated(pagination);
  }

  @Post('upgrade-premium')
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
  @ApiOperation({ summary: 'Get premium status of the authenticated user' })
  async getPremiumStatus(@CurrentUser() user: AuthUser) {
    return this.userService.getPremiumStatus(user.id);
  }

  // ── Self-service profile (any authenticated user, own account only) ──
  // Declared before the ':id' routes so '/user/me' is not captured as an id.
  @Get('me')
  @ApiOperation({ summary: "Get the authenticated user's profile" })
  getMyProfile(@CurrentUser() user: AuthUser) {
    return this.userService.getProfile(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: "Update the authenticated user's profile" })
  updateMyProfile(
    @CurrentUser() user: AuthUser,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(user.id, updateProfileDto);
  }

  @Post('me/avatar')
  @ApiOperation({ summary: "Upload the authenticated user's avatar" })
  @UseInterceptors(
    FileInterceptor(
      'file',
      multerStorage(`${process.env.UPLOAD_DIR ?? './uploads'}/users`),
    ),
  )
  uploadMyAvatar(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.userService.uploadAvatar(user.id, file);
  }

  @Get(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get a user by ID' })
  @ApiParam({ name: 'id', type: String })
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Update a user' })
  @ApiParam({ name: 'id', type: String })
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(id, updateUserDto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Delete a user' })
  @ApiParam({ name: 'id', type: String })
  remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }

  @Patch(':id/ban')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Ban a user (Admin only)' })
  @ApiParam({ name: 'id', type: String })
  ban(@Param('id') id: string) {
    return this.userService.setBanned(id, true);
  }

  @Patch(':id/unban')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Unban a user (Admin only)' })
  @ApiParam({ name: 'id', type: String })
  unban(@Param('id') id: string) {
    return this.userService.setBanned(id, false);
  }

  @Post(':id/avatar')
  @Roles('ADMIN')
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
