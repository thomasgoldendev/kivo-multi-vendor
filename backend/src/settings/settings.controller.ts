import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  UseInterceptors,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IsString, MinLength, MaxLength } from 'class-validator';
import { SettingsService } from './settings.service';
import { multerStorage } from 'src/common/multer/multer.config';
import { AuthGuard } from 'src/auth/auth.guard';
import { Roles } from 'src/auth/roles.decorator';

class SetPlatformNameDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name!: string;
}

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all platform settings (name + logo URL)' })
  getSettings() {
    return this.settingsService.getSettings();
  }

  @Put('name')
  @UseGuards(AuthGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Update the platform name (Admin only)' })
  setPlatformName(@Body() dto: SetPlatformNameDto) {
    return this.settingsService.setPlatformName(dto.name);
  }

  @Post('logo')
  @UseGuards(AuthGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Upload a new platform logo (Admin only)' })
  @UseInterceptors(
    FileInterceptor(
      'file',
      multerStorage(`${process.env.UPLOAD_DIR ?? './uploads'}/platform`),
    ),
  )
  uploadLogo(@UploadedFile() file: Express.Multer.File) {
    return this.settingsService.uploadLogo(file);
  }
}
