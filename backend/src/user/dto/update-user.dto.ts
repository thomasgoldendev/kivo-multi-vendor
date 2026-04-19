import { ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';
import {
  IsBoolean,
  IsDate,
  IsIn,
  IsOptional,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole } from 'src/generated/prisma/enums';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @ApiPropertyOptional({
    example: 'SELLER',
    enum: ['CUSTOMER', 'SELLER', 'ADMIN'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['CUSTOMER', 'SELLER', 'ADMIN'])
  role?: UserRole;

  @ApiPropertyOptional({
    example: true,
    description: 'Grant or revoke premium account status',
  })
  @IsOptional()
  @IsBoolean()
  isPremium?: boolean;

  @ApiPropertyOptional({
    description: 'Premium subscription expiration date',
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  premiumExpiresAt?: Date;
}
