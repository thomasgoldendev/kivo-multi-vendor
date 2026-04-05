import {
  Controller,
  Get,
  Patch,
  Param,
  Delete,
  Body,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { UserService } from './user.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';

@ApiTags('Users')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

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
}
