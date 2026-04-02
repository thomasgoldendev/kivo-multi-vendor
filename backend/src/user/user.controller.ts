import { Controller, Get, Patch, Param, Delete, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { UserService } from './user.service';
import { UpdateUserDto } from './dto/update-user.dto';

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
      'Returns id, name, email, role and createdAt for each user without related stores and orders',
  })
  findAllDisplay() {
    return this.userService.findAllDisplay();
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
