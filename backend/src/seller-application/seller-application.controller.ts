import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { SellerApplicationService } from './seller-application.service';
import { CreateSellerApplicationDto } from './dto/create-seller-application.dto';
import { UpdateSellerApplicationStatusDto } from './dto/update-seller-application-status.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { Roles } from 'src/auth/roles.decorator';
import { CurrentUser } from 'src/auth/current-user.decorator';
import { multerDocumentStorage } from 'src/common/multer/multer.config';
import { SellerApplicationStatus } from 'src/generated/prisma/client';

const uploadDir = `${process.env.UPLOAD_DIR ?? './uploads'}/seller-documents`;

@ApiTags('Seller Applications')
@Controller('seller-application')
export class SellerApplicationController {
  constructor(private readonly service: SellerApplicationService) {}

  /**
   * Customer submits a new seller application with documents
   */
  @Post()
  @UseGuards(AuthGuard)
  @Roles('CUSTOMER')
  @ApiOperation({ summary: 'Submit a seller application' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'idDocument', maxCount: 1 },
        { name: 'businessLicense', maxCount: 1 },
      ],
      multerDocumentStorage(uploadDir),
    ),
  )
  create(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateSellerApplicationDto,
    @UploadedFiles()
    files: {
      idDocument?: Express.Multer.File[];
      businessLicense?: Express.Multer.File[];
    },
  ) {
    const idDocument = files?.idDocument?.[0];
    if (!idDocument) {
      throw new BadRequestException('ID document is required');
    }
    return this.service.create(
      user.id,
      dto,
      idDocument,
      files?.businessLicense?.[0],
    );
  }

  /**
   * Get the current user's application (any authenticated user)
   */
  @Get('my')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: "Get the current user's seller application" })
  findMy(@CurrentUser() user: { id: string }) {
    return this.service.findMy(user.id);
  }

  /**
   * Admin: list all applications with optional status filter
   */
  @Get()
  @UseGuards(AuthGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'List all seller applications (admin)' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: SellerApplicationStatus,
    @Query('search') search?: string,
  ) {
    return this.service.findAll(
      page ? +page : 1,
      limit ? +limit : 20,
      status,
      search,
    );
  }

  /**
   * Admin: approve / reject / request more info
   */
  @Patch(':id/status')
  @UseGuards(AuthGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Update application status (admin)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSellerApplicationStatusDto,
  ) {
    return this.service.updateStatus(+id, dto);
  }
}
